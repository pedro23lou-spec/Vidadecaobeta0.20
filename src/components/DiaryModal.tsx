import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookLock,
  Clock,
  Eye,
  HeartHandshake,
  Lock,
  Paperclip,
  Unlock,
  X,
} from 'lucide-react';
import type { DiaryEntry } from '../types/game';
import { formatLockpickCooldownRemaining } from '../services/lifeSystems';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

export type DiaryViewPhase =
  | 'choice'
  | 'refused'
  | 'reading_permitted'
  | 'reading_sneak'
  | 'reading_lockpicked'
  | 'caught'
  | 'locked_working';

export type DiarySneakSituation =
  | 'awake_inside'
  | 'outside_yard'
  | 'sleeping_light'
  | 'sleeping_deep';

export interface DiarySneakInfo {
  situation: DiarySneakSituation;
  tensionPct: number;
  tier: 'low' | 'rising' | 'high' | 'critical';
  elapsedSec: number;
}

interface DiaryModalProps {
  isOpen: boolean;
  phase: DiaryViewPhase;
  petName: string;
  affinity: number;
  entries: DiaryEntry[];
  hasUnreadEntry?: boolean;
  isCaughtApproaching?: boolean;
  caughtAffinityLoss?: number;
  refusalAffinityLoss?: number;
  lockpickCooldownEndTime?: number;
  lockpickLastFailed?: boolean;
  awayReason?: 'working' | 'away';
  sneakInfo?: DiarySneakInfo | null;
  onClose: () => void;
  onAskPermission: () => void;
  onSneakRead: () => void;
  onTryLockpickWithClip?: () => void;
}

function getAskPermissionPct(affinity: number): number {
  if (affinity > 95) return 95;
  if (affinity > 80) return 50;
  if (affinity >= 40) return 10;
  return 5;
}

function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export const DiaryModal: React.FC<DiaryModalProps> = ({
  isOpen,
  phase,
  petName,
  affinity,
  entries,
  hasUnreadEntry = false,
  isCaughtApproaching = false,
  caughtAffinityLoss = 15,
  refusalAffinityLoss = 3,
  lockpickCooldownEndTime = 0,
  lockpickLastFailed = false,
  awayReason = 'working',
  sneakInfo = null,
  onClose,
  onAskPermission,
  onSneakRead,
  onTryLockpickWithClip,
}) => {
  const { guard, isGuarded, arm } = useMenuOpenGuard(isOpen, 500, phase);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen || phase !== 'locked_working' || lockpickCooldownEndTime <= Date.now()) {
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, lockpickCooldownEndTime, phase]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGuarded()) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isGuarded, isOpen, onClose]);

  if (!isOpen) return null;

  const askPermissionPct = getAskPermissionPct(affinity);
  const lockpickCooldownRemainingMs = Math.max(0, lockpickCooldownEndTime - nowMs);
  const isLockpickCoolingDown = lockpickCooldownRemainingMs > 0;

  const handleSafeClose = guard(() => {
    arm();
    onClose();
  });

  const handleSafeAsk = guard(() => {
    arm();
    onAskPermission();
  });

  const handleSafeSneak = guard(() => {
    arm();
    onSneakRead();
  });

  const handleSafeLockpick = guard(() => {
    if (!onTryLockpickWithClip) return;
    arm();
    onTryLockpickWithClip();
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Diário Secreto de ${petName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleSafeClose();
      }}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5ECE8] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {phase === 'locked_working' ? (
              <Lock className="w-5 h-5 text-amber-700" />
            ) : (
              <BookLock className="w-5 h-5 text-[#7C2D49]" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-[#2B2520]">
                  Diário Secreto de {petName}
                </h2>
                {phase !== 'locked_working' && hasUnreadEntry && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                    ● Nova página
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6C6054] tabular-nums">
                {phase === 'locked_working'
                  ? awayReason === 'working'
                    ? '🔒 Trancado com cadeado durante o expediente'
                    : '🔒 Trancado com cadeado enquanto está fora de casa'
                  : `${entries.length} ${entries.length === 1 ? 'página escrita' : 'páginas escritas'}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSafeClose}
            aria-label="Fechar diário"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-4 sm:p-5 overflow-y-auto">
          {phase === 'locked_working' && (
            <div className="text-center py-4 space-y-3.5">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-display font-bold text-base text-[#2B2520]">
                Diário trancado com cadeado!
              </h3>
              <p className="text-sm text-[#5C5044] leading-relaxed">
                <strong>{petName}</strong>{' '}
                {awayReason === 'working'
                  ? 'está fora trabalhando e levou a chave do cadeado. A leitura normal só volta quando ele retornar para casa.'
                  : 'está fora de casa e levou a chave do cadeado. A leitura normal só fica disponível quando ele estiver em casa.'}
              </p>

              {lockpickLastFailed && isLockpickCoolingDown && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900 leading-relaxed">
                  📎 O cadeado <strong>não abriu</strong> na tentativa com clips! Ele permanece
                  trancado enquanto o cooldown de 30 minutos não zerar.
                </div>
              )}

              {onTryLockpickWithClip && (
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    disabled={isLockpickCoolingDown}
                    onClick={handleSafeLockpick}
                    className={`w-full py-2.5 px-4 rounded-2xl font-display font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 ${
                      isLockpickCoolingDown
                        ? 'bg-stone-200 border border-stone-300 text-stone-600 cursor-not-allowed'
                        : 'bg-[#7C2D49] hover:bg-[#64223A] text-white cursor-pointer shadow-sm'
                    }`}
                  >
                    {isLockpickCoolingDown ? (
                      <>
                        <Clock className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums">
                          Clips em recarga ({formatLockpickCooldownRemaining(lockpickCooldownRemainingMs)})
                        </span>
                      </>
                    ) : (
                      <>
                        <Paperclip className="w-4 h-4 shrink-0" />
                        <span>Tentar abrir cadeado com clips</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-[#7A6E61] leading-snug">
                    {isLockpickCoolingDown
                      ? 'Aguarde o cooldown de 30 minutos zerar para tentar forçar o cadeado novamente.'
                      : 'Minigame difícil · mesmo acertando os pinos o cadeado pode não abrir (30 min de cooldown se falhar).'}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleSafeClose}
                className="mt-1 px-4 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-semibold hover:bg-[#3E352D] transition-colors cursor-pointer"
              >
                Voltar
              </button>
            </div>
          )}

          {phase === 'choice' && (
            <div className="space-y-4">
              {isCaughtApproaching && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    Ops! {petName} percebeu você mexendo no diário e está vindo até aqui...
                  </span>
                </div>
              )}

              <p className="text-sm text-[#4A4036] leading-relaxed">
                O caderno de couro de {petName} está fechado com um cadeado dourado. Como você
                quer tentar ler?
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isCaughtApproaching}
                  onClick={handleSafeAsk}
                  className="flex flex-col items-start gap-2 p-4 rounded-2xl bg-white border border-[#DFD5C5] hover:border-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-all cursor-pointer"
                >
                  <HeartHandshake className="w-5 h-5 text-emerald-700" />
                  <div>
                    <p className="font-semibold text-sm text-[#2B2520]">Pedir para ler</p>
                    <p className="text-xs text-[#6C6054] mt-1 leading-relaxed">
                      Chance atual de aceitar: <strong>{askPermissionPct}%</strong> (afinidade{' '}
                      {Math.round(affinity)}). Se recusar, você perde{' '}
                      <strong className="text-amber-800">-{refusalAffinityLoss} Afinidade</strong>.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={isCaughtApproaching}
                  onClick={handleSafeSneak}
                  className="flex flex-col items-start gap-2 p-4 rounded-2xl bg-[#FFF6F6] border border-rose-200 hover:border-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-all cursor-pointer"
                >
                  <Eye className="w-5 h-5 text-rose-700" />
                  <div>
                    <p className="font-semibold text-sm text-[#2B2520]">Ler escondido</p>
                    <p className="text-xs text-[#6C6054] mt-1 leading-relaxed">
                      Há risco de flagra se {petName} estiver por perto ou perceber! Se notar, perde{' '}
                      <strong className="text-rose-700">-15 a -20 Afinidade</strong>.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {phase === 'refused' && (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-base text-[#2B2520]">
                {petName} segurou o diário e recusou!
              </h3>
              <p className="text-sm text-[#5C5044] leading-relaxed">
                “Ei, ainda é muito pessoal... prefiro guardar isso comigo por enquanto.” —{' '}
                {petName} ficou desconfortável com a insistência (
                <strong className="text-rose-700">-{refusalAffinityLoss} Afinidade</strong>). Quanto
                maior a afinidade (atual: {Math.round(affinity)}/100 · chance: {askPermissionPct}%),
                mais fácil ele aceitar!
              </p>
              <button
                type="button"
                onClick={handleSafeClose}
                className="mt-2 px-4 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
              >
                Entendi
              </button>
            </div>
          )}

          {phase === 'caught' && (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-rose-900">
                FLAGRA! {petName} pegou você lendo!
              </h3>
              <p className="text-sm text-[#4A4036] leading-relaxed">
                “Ei!! Isso é privado!! Como pôde mexer no meu diário?!” — {petName} fechou o
                caderno na sua cara, perdeu muita confiança (
                <strong className="text-rose-700">-{caughtAffinityLoss} Afinidade</strong>) e ficou
                bem emburrado.
              </p>
              <button
                type="button"
                onClick={handleSafeClose}
                className="mt-2 px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 cursor-pointer"
              >
                Fechar rápido
              </button>
            </div>
          )}

          {(phase === 'reading_permitted' ||
            phase === 'reading_sneak' ||
            phase === 'reading_lockpicked') && (
            <div className="space-y-4">
              {phase === 'reading_lockpicked' ? (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
                  <Unlock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Cadeado aberto com clips! <strong>{petName}</strong>{' '}
                    {awayReason === 'working' ? 'está no trabalho' : 'está fora de casa'} — leia em
                    sigilo antes que ele volte.
                  </span>
                </div>
              ) : phase === 'reading_sneak' ? (
                isCaughtApproaching ? (
                  <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      🚨 {petName} percebeu você lendo escondido e está se aproximando!
                    </span>
                  </div>
                ) : sneakInfo?.situation === 'outside_yard' ? (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-medium space-y-1">
                    <p className="font-semibold">
                      🌿 {petName} está fora de casa no momento — leia rápido!
                    </p>
                    <p className="text-[11px] text-emerald-900/90 leading-snug">
                      Sem risco de flagra enquanto ele continuar lá fora, mas se voltar para dentro de casa e vir o diário aberto, pode dar flagra na hora!
                    </p>
                  </div>
                ) : sneakInfo?.situation === 'sleeping_deep' ||
                  sneakInfo?.situation === 'sleeping_light' ? (
                  <div
                    className={`px-3.5 py-2.5 rounded-xl border text-xs space-y-2 ${
                      sneakInfo.tier === 'critical'
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : sneakInfo.tier === 'high'
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-indigo-50 border-indigo-200 text-indigo-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>
                        {sneakInfo.situation === 'sleeping_deep'
                          ? sneakInfo.tier === 'low'
                            ? `😴 ${petName} está em sono profundo (risco baixo no início)`
                            : sneakInfo.tier === 'rising'
                              ? `😪 ${petName} se mexeu no sono... risco subindo!`
                              : `🚨 ${petName} quase acordando! Feche o diário agora!`
                          : sneakInfo.tier === 'high' || sneakInfo.tier === 'critical'
                            ? `🚨 Cochilo quase acabando! Feche rápido!`
                            : `💤 ${petName} está cochilando (sono leve) — leia rapidinho!`}
                      </span>
                      <span className="text-[10.5px] font-bold tabular-nums shrink-0">
                        {sneakInfo.tensionPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          sneakInfo.tier === 'critical'
                            ? 'bg-rose-600'
                            : sneakInfo.tier === 'high'
                              ? 'bg-amber-600'
                              : sneakInfo.tier === 'rising'
                                ? 'bg-amber-500'
                                : 'bg-indigo-600'
                        }`}
                        style={{ width: `${Math.max(4, sneakInfo.tensionPct)}%` }}
                      />
                    </div>
                    <p className="text-[11px] opacity-90 leading-snug">
                      Quanto mais tempo o diário ficar aberto, maior a chance de {petName} acordar e dar flagra (-15 Afinidade).
                    </p>
                  </div>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium">
                    ⚠️ Leitura secreta: {petName} está acordado dentro de casa! Feche rápido antes que ele olhe para cá (-15 Afinidade).
                  </div>
                )
              ) : (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
                  {petName} sorriu e deixou você ler o diário dele com carinho!
                </div>
              )}

              {entries.length === 0 ? (
                <div className="text-center py-6 text-sm text-[#6C6054]">
                  As páginas ainda estão em branco. Logo {petName} vai escrever aqui sobre a rotina
                  e o que anda sentindo!
                </div>
              ) : (
                <div className="space-y-3">
                  {entries.map((entry) => (
                    <article
                      key={entry.id}
                      className="bg-white border border-[#E5DDD0] rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-display font-bold text-sm text-[#2B2520]">
                          {entry.title}
                        </h4>
                        <span className="text-[11px] text-[#7A6E61] tabular-nums shrink-0">
                          {formatDateTime(entry.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-[#3E352D] italic leading-relaxed">
                        “{entry.content}”
                      </p>
                      <p className="text-[11px] text-[#7A6E61]">
                        Humor: {entry.mood} · Afinidade na época: {entry.affinityAtTime}/100
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {phase === 'reading_sneak' && !isCaughtApproaching && (
          <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-[#E5DDD0] bg-[#F5ECE8] flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#6C6054] font-medium truncate">
              {sneakInfo?.situation === 'outside_yard'
                ? 'Feche antes que entre em casa'
                : sneakInfo?.situation === 'sleeping_deep' ||
                    sneakInfo?.situation === 'sleeping_light'
                  ? 'Leia rápido e feche antes que acorde'
                  : 'Feche rápido antes que perceba'}
            </span>
            <button
              type="button"
              onClick={handleSafeClose}
              className="px-4 py-2 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] text-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              Fechar Diário Rápido
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
