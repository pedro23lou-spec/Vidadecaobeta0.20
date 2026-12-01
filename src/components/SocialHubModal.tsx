import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  Home,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {
  CityHouseholdInfo,
  CityResident,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  HouseTier,
  IceCreamMenuItem,
  ParkOutingMode,
  ResidentLocationStatus,
  WorkGig,
} from '../types/game';
import { CITY_HOUSES } from '../world/cityData';
import {
  canInviteResidentForOuting,
  getComplementaryBonds,
  getHouseholdBondLabel,
  getRelationshipTierLabel,
  getResidentAgeDisplay,
  getResidentParkStatus,
  getResidentStatusLabel,
  HOUSEHOLD_BOND_META,
  isVendorOnCartSchedule,
} from '../services/cityResidents';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';
import { ParkResidentModal, ResidentPortrait } from './ParkResidentModal';

interface SocialHubModalProps {
  isOpen: boolean;
  initialResidentId?: string | null;
  onClose: () => void;
  petName: string;
  coins: number;
  hasMarketDiscountBoost?: boolean;
  energy: number;
  careerXp: number;
  isWorking: boolean;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  activeWorkLabel?: string | null;
  houseTier: HouseTier;
  adultMode: boolean;
  activeScene: 'home' | 'city' | 'park' | 'neighbor_house';
  visitingHouseId: string | null;
  residents: CityResident[];
  households?: Record<string, CityHouseholdInfo>;
  activeOutingResidentId?: string | null;
  onSyncResidentWindows?: () => void;
  onGreetResident: (residentId: string) => {
    ok: boolean;
    speechLine: string;
    firstContact: boolean;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
    message?: string;
  };
  onSocialAction: (
    residentId: string,
    actionId: CityResidentSocialActionId
  ) => {
    ok: boolean;
    message: string;
    speechLine: string;
    tone: CityResidentSocialTone;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
  };
  onInviteOuting: (
    residentId: string,
    mode: ParkOutingMode
  ) => {
    ok: boolean;
    message: string;
  };
  onInviteCohabitation?: (residentId: string) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  onBuyIceCream: (
    residentId: string,
    item: IceCreamMenuItem
  ) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  onStartIceCreamQuickGig?: (residentId: string) => {
    ok: boolean;
    message?: string;
  };
  onSelectIceCreamWorkGig?: (
    residentId: string,
    gig: WorkGig
  ) => {
    ok: boolean;
    message?: string;
  };
  onAbandonWorkEarly?: () => void;
}

type SocialFilter = 'all' | 'met' | 'bonds' | 'in_park';

export const SocialHubModal: React.FC<SocialHubModalProps> = ({
  isOpen,
  initialResidentId = null,
  onClose,
  petName,
  coins,
  hasMarketDiscountBoost = false,
  energy,
  careerXp,
  isWorking,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward,
  activeWorkXp,
  activeWorkLabel,
  houseTier,
  adultMode,
  activeScene,
  visitingHouseId,
  residents,
  households,
  activeOutingResidentId = null,
  onSyncResidentWindows,
  onGreetResident,
  onSocialAction,
  onInviteOuting,
  onInviteCohabitation,
  onBuyIceCream,
  onStartIceCreamQuickGig,
  onSelectIceCreamWorkGig,
  onAbandonWorkEarly,
}) => {
  const [filter, setFilter] = useState<SocialFilter>('all');
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(
    initialResidentId
  );
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const { guard } = useMenuOpenGuard(isOpen, 750);

  useEffect(() => {
    if (!isOpen) {
      setSelectedResidentId(null);
      setInviteFeedback(null);
      return;
    }
    setNowTick(Date.now());
    setInviteFeedback(null);
    onSyncResidentWindows?.();
    setSelectedResidentId(initialResidentId ?? null);
  }, [isOpen, initialResidentId, onSyncResidentWindows]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const nowDate = useMemo(() => new Date(nowTick), [nowTick]);

  const statusMap = useMemo(() => {
    const map = new Map<string, ResidentLocationStatus>();
    for (const r of residents) {
      map.set(r.id, getResidentParkStatus(r, nowDate));
    }
    return map;
  }, [residents, nowDate]);

  if (!isOpen) return null;

  const cohabitingPartner =
    residents.find(
      (r) => r.futureHomeHouseId === 'house-1' && r.cohabitation?.cohabiting
    ) ?? null;

  const visibleResidents = residents.filter(
    (r) => !r.isTouristVisitor || r.hasMet
  );
  const metCount = visibleResidents.filter((r) => r.hasMet).length;
  const bondCount = visibleResidents.filter(
    (r) =>
      r.hasMet &&
      (r.relationship.friendship >= 25 ||
        r.relationship.romance >= 10 ||
        Boolean(r.cohabitation?.cohabiting) ||
        getComplementaryBonds(r).length > 0)
  ).length;
  const inParkCount = visibleResidents.filter((r) => {
    const st = statusMap.get(r.id);
    return st === 'strolling_park' || st === 'at_cart';
  }).length;

  const filteredResidents = visibleResidents
    .filter((res) => {
      if (filter === 'met') return res.hasMet;
      if (filter === 'bonds') {
        return (
          res.hasMet &&
          (res.relationship.friendship >= 25 ||
            res.relationship.romance >= 10 ||
            Boolean(res.cohabitation?.cohabiting) ||
            getComplementaryBonds(res).length > 0)
        );
      }
      if (filter === 'in_park') {
        const st = statusMap.get(res.id);
        return st === 'strolling_park' || st === 'at_cart';
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const aCohab = a.futureHomeHouseId === 'house-1' && a.cohabitation?.cohabiting ? 1 : 0;
      const bCohab = b.futureHomeHouseId === 'house-1' && b.cohabitation?.cohabiting ? 1 : 0;
      if (aCohab !== bCohab) return bCohab - aCohab;
      if (a.hasMet !== b.hasMet) return a.hasMet ? -1 : 1;
      const aScore = a.relationship.friendship + a.relationship.romance * 1.4;
      const bScore = b.relationship.friendship + b.relationship.romance * 1.4;
      return bScore - aScore;
    });

  const selectedResident = selectedResidentId
    ? residents.find((r) => r.id === selectedResidentId) ?? null
    : null;
  const selectedStatus = selectedResident
    ? statusMap.get(selectedResident.id) ?? 'at_home'
    : null;

  const resolveInteractionContext = (
    res: CityResident | null
  ): 'park' | 'city_map' | 'neighbor_house' | 'player_home' => {
    if (!res) return 'city_map';
    const isPartnerAtHome =
      res.futureHomeHouseId === 'house-1' && res.cohabitation?.cohabiting;
    if (isPartnerAtHome && activeScene === 'home') return 'player_home';
    if (
      activeScene === 'neighbor_house' &&
      visitingHouseId &&
      res.futureHomeHouseId === visitingHouseId
    ) {
      return 'neighbor_house';
    }
    if (activeScene === 'park') return 'park';
    return 'city_map';
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Social · Moradores, Vínculos e Convites"
      onClick={guard((e) => {
        if (e.target === e.currentTarget && !selectedResident) onClose();
      })}
    >
      <div className="w-full max-w-2xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-pink-100 border border-pink-200 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-pink-700" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                Social · Moradores &amp; Vínculos
              </h2>
              <p className="text-[11px] text-[#6C6054] truncate">
                Lista de vizinhos de {petName}, vínculos, convites e fichas completas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar painel social"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/70 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-[#EFE8DC] flex items-center gap-1.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={guard(() => setFilter('all'))}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
              filter === 'all'
                ? 'bg-[#2B2520] text-[#FAF7F2]'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            Todos ({visibleResidents.length})
          </button>
          <button
            type="button"
            onClick={guard(() => setFilter('met'))}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
              filter === 'met'
                ? 'bg-emerald-700 text-white'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            Conhecidos ({metCount})
          </button>
          <button
            type="button"
            onClick={guard(() => setFilter('bonds'))}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
              filter === 'bonds'
                ? 'bg-amber-600 text-white'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            Vínculos ({bondCount})
          </button>
          <button
            type="button"
            onClick={guard(() => setFilter('in_park'))}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
              filter === 'in_park'
                ? 'bg-pink-600 text-white'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            No Parque ({inParkCount})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {inviteFeedback && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-bold text-amber-950">
              {inviteFeedback}
            </div>
          )}

          {cohabitingPartner && (
            <div className="rounded-2xl bg-gradient-to-r from-pink-50 to-amber-50 border border-pink-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Home className="w-4 h-4 text-pink-600 shrink-0" />
                <div className="min-w-0 text-xs">
                  <span className="font-bold text-[#2B2520]">
                    🏡 Morando Junto: {cohabitingPartner.name}
                  </span>
                  <p className="text-[11px] text-[#6C6054] truncate">
                    Divide a Casa Nº 101 com você e {petName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={guard(() => setSelectedResidentId(cohabitingPartner.id))}
                className="px-3 py-1.5 rounded-xl bg-pink-600 text-white text-[11px] font-bold hover:bg-pink-700 cursor-pointer shrink-0"
              >
                Abrir Ficha Completa
              </button>
            </div>
          )}

          {filteredResidents.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E5DDD0] p-6 text-center text-xs text-[#6C6054]">
              Nenhum morador encontrado neste filtro. Visite o Parque Municipal ou bata na porta dos vizinhos para conhecer novos pets!
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredResidents.map((res) => {
                const st = statusMap.get(res.id) ?? 'at_home';
                const onCart =
                  st === 'at_cart' &&
                  res.role === 'sorveteiro' &&
                  isVendorOnCartSchedule(res, nowDate);
                const isCohabiting =
                  res.futureHomeHouseId === 'house-1' &&
                  Boolean(res.cohabitation?.cohabiting);
                const houseMeta = CITY_HOUSES.find(
                  (h) => h.id === res.futureHomeHouseId
                );
                const housemates = residents.filter(
                  (other) =>
                    other.futureHomeHouseId === res.futureHomeHouseId &&
                    other.id !== res.id
                );
                const houseInfo = households?.[res.futureHomeHouseId];
                const bondType =
                  houseInfo?.bondType ?? res.householdBond?.bondType ?? null;
                const allMatesMet =
                  !isCohabiting &&
                  housemates.length > 0 &&
                  housemates.every((m) => m.hasMet);
                const bondMeta = bondType ? HOUSEHOLD_BOND_META[bondType] : null;
                const bondLabel =
                  bondType && housemates.length > 0
                    ? getHouseholdBondLabel(bondType, [res, ...housemates])
                    : res.householdBond?.bondLabel ?? null;

                const compBonds = res.hasMet ? getComplementaryBonds(res) : [];
                const outingCheck = canInviteResidentForOuting(
                  res,
                  st,
                  'outing',
                  isWorking
                );
                const dateCheck = canInviteResidentForOuting(
                  res,
                  st,
                  'date',
                  isWorking
                );
                const isActiveOuting = activeOutingResidentId === res.id;

                return (
                  <div
                    key={res.id}
                    className="p-3.5 rounded-2xl bg-white border border-[#E5DDD0] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-13 h-13 rounded-2xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                          <ResidentPortrait
                            resident={res}
                            isVendorOnDuty={onCart}
                            size={48}
                          />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display font-bold text-sm text-[#2B2520] truncate">
                              {res.hasMet ? res.name : '?????'}
                            </span>
                            <span
                              className={`text-[10.5px] font-bold ${
                                res.hasMet ? 'text-emerald-800' : 'text-[#7A6E61]'
                              }`}
                            >
                              {res.hasMet
                                ? getRelationshipTierLabel(res)
                                : 'Desconhecido'}
                            </span>
                            {(() => {
                              const ageInfo = getResidentAgeDisplay(res);
                              return (
                                <span
                                  title={ageInfo.detailLabel}
                                  className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[9.5px] font-bold tabular-nums"
                                >
                                  🎂 {ageInfo.shortLabel}
                                </span>
                              );
                            })()}
                            {res.hasMet && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold ${
                                  res.isTouristVisitor
                                    ? 'bg-sky-100 text-sky-900'
                                    : 'bg-[#EFE8DC] text-[#5C5044]'
                                }`}
                              >
                                {isCohabiting
                                  ? '🏡 Casa Nº 101'
                                  : res.isTouristVisitor
                                    ? '🧳 Turista'
                                    : houseMeta
                                      ? `🏠 ${houseMeta.number}`
                                      : '🏠 Bairro'}
                              </span>
                            )}
                            {isActiveOuting && (
                              <span className="px-1.5 py-0.5 rounded bg-pink-100 text-pink-800 text-[9.5px] font-bold">
                                🌟 Em passeio
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-[#6C6054] truncate">
                            {res.hasMet
                              ? getResidentStatusLabel(res, st)
                              : 'Você ainda não conheceu este pet.'}
                          </p>

                          {res.hasMet ? (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] text-[#5C5044] pt-0.5">
                              <span>💛 Amiz: {res.relationship.friendship}</span>
                              <span>💘 Rom: {res.relationship.romance}</span>
                              <span>💢 Atrito: {res.relationship.hostility}</span>
                              {allMatesMet && bondMeta && bondLabel && (
                                <span className="font-bold text-emerald-900">
                                  {bondMeta.emoji} {bondLabel}
                                </span>
                              )}
                              {compBonds.map((b) => (
                                <span
                                  key={b.id}
                                  className="font-bold text-[#2B2520]"
                                >
                                  {b.emoji} {b.label}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#8C7E6E] pt-0.5">
                              <span>💛 Amiz: ???</span>
                              <span>💘 Rom: ???</span>
                              <span>💢 Atrito: ???</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={guard(() => setSelectedResidentId(res.id))}
                        className="px-3 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3D352E] cursor-pointer shrink-0"
                      >
                        {res.hasMet ? 'Abrir Ficha Completa' : 'Ver Ficha'}
                      </button>
                    </div>

                    {res.hasMet && (outingCheck.ok || dateCheck.ok) && !isActiveOuting && (
                      <div className="pt-2 border-t border-[#F0EAE0] flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] font-bold text-[#6C6054] inline-flex items-center gap-1">
                          <CalendarHeart className="w-3 h-3 text-pink-600" />
                          Convites rápidos:
                        </span>
                        {outingCheck.ok && (
                          <button
                            type="button"
                            onClick={guard(() => {
                              const r = onInviteOuting(res.id, 'outing');
                              if (r.ok) {
                                onClose();
                              } else {
                                setInviteFeedback(r.message);
                              }
                            })}
                            className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 cursor-pointer"
                          >
                            🎉 Sair / Rolê
                          </button>
                        )}
                        {dateCheck.ok && (
                          <button
                            type="button"
                            onClick={guard(() => {
                              const r = onInviteOuting(res.id, 'date');
                              if (r.ok) {
                                onClose();
                              } else {
                                setInviteFeedback(r.message);
                              }
                            })}
                            className="px-2.5 py-1 rounded-lg bg-pink-600 text-white text-[11px] font-bold hover:bg-pink-700 cursor-pointer"
                          >
                            💘 Encontro
                          </button>
                        )}
                        {res.relationship.romance >= 70 && !isCohabiting && houseTier >= 2 && (
                          <span className="text-[10.5px] font-bold text-amber-800 inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Pronto p/ Morar Junto (abra a ficha)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Detailed Sheet inside Social */}
      <ParkResidentModal
        isOpen={Boolean(selectedResident)}
        mode="resident"
        presentation="full"
        resident={selectedResident}
        status={selectedStatus}
        initialShowMenu={false}
        petName={petName}
        coins={coins}
        hasMarketDiscountBoost={hasMarketDiscountBoost}
        energy={energy}
        careerXp={careerXp}
        isWorking={isWorking}
        workStartTime={workStartTime}
        workDurationMs={workDurationMs}
        workEndTime={workEndTime}
        activeWorkReward={activeWorkReward}
        activeWorkXp={activeWorkXp}
        activeWorkLabel={activeWorkLabel}
        houseTier={houseTier}
        adultMode={adultMode}
        interactionContext={resolveInteractionContext(selectedResident)}
        allResidents={residents}
        households={households}
        isOnOutingWithThisResident={Boolean(
          activeOutingResidentId && selectedResident?.id === activeOutingResidentId
        )}
        onClose={() => setSelectedResidentId(null)}
        onGreet={onGreetResident}
        onSocialAction={onSocialAction}
        onInviteOuting={(residentId, mode) => {
          const res = onInviteOuting(residentId, mode);
          if (res.ok) {
            setSelectedResidentId(null);
            onClose();
          }
          return res;
        }}
        onInviteCohabitation={onInviteCohabitation}
        onBuyIceCream={onBuyIceCream}
        onStartIceCreamQuickGig={onStartIceCreamQuickGig}
        onSelectIceCreamWorkGig={onSelectIceCreamWorkGig}
        onAbandonWorkEarly={onAbandonWorkEarly}
      />
    </div>
  );
};
