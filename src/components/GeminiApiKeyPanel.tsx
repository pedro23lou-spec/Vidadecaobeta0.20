import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
} from 'lucide-react';
import {
  clearStoredGeminiApiKey,
  getGeminiKeyAvailability,
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
} from '../services/geminiService';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface GeminiApiKeyPanelProps {
  defaultExpanded?: boolean;
  forceExpanded?: boolean;
  onKeyStatusChange?: (status: { hasLocalKey: boolean; hasServerKey: boolean }) => void;
}

const AI_STUDIO_KEY_URL = 'https://aistudio.google.com/apikey';

export const GeminiApiKeyPanel: React.FC<GeminiApiKeyPanelProps> = ({
  defaultExpanded = false,
  forceExpanded,
  onKeyStatusChange,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredGeminiApiKey());
  const [savedLocalKey, setSavedLocalKey] = useState(() => getStoredGeminiApiKey());
  const [hasServerKey, setHasServerKey] = useState(false);
  const [showApiKeyText, setShowApiKeyText] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const { guard } = useMenuOpenGuard(expanded, 750);

  useEffect(() => {
    if (forceExpanded) {
      setExpanded(true);
    }
  }, [forceExpanded]);

  useEffect(() => {
    const currentLocal = getStoredGeminiApiKey();
    setSavedLocalKey(currentLocal);
    setApiKeyInput(currentLocal);

    let cancelled = false;
    void getGeminiKeyAvailability().then((status) => {
      if (cancelled) return;
      setHasServerKey(status.hasServerKey);
      onKeyStatusChange?.({
        hasLocalKey: currentLocal.length > 0,
        hasServerKey: status.hasServerKey,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [onKeyStatusChange]);

  const hasActiveKey = savedLocalKey.length > 0 || hasServerKey;

  const handleSave = () => {
    const cleaned = setStoredGeminiApiKey(apiKeyInput);
    setSavedLocalKey(cleaned);
    setApiKeyInput(cleaned);
    onKeyStatusChange?.({
      hasLocalKey: cleaned.length > 0,
      hasServerKey,
    });
    if (cleaned) {
      setFeedback({
        ok: true,
        text: 'Chave salva neste navegador! Conversas e desenhos colaborativos já podem usá-la.',
      });
    } else {
      setFeedback({
        ok: true,
        text: 'Chave removida. O modo local automático continua funcionando normalmente.',
      });
    }
  };

  const handleClear = () => {
    clearStoredGeminiApiKey();
    setSavedLocalKey('');
    setApiKeyInput('');
    onKeyStatusChange?.({
      hasLocalKey: false,
      hasServerKey,
    });
    setFeedback({
      ok: true,
      text: 'Chave removida deste navegador.',
    });
  };

  return (
    <div className="rounded-xl border border-[#DFD5C5] bg-[#F5EFE6]/85">
      <button
        type="button"
        onClick={() => {
          setExpanded((prev) => !prev);
          setFeedback(null);
        }}
        aria-expanded={expanded}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs text-[#2B2520] hover:bg-[#EFE8DC]/70 rounded-xl transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 font-bold min-w-0">
          <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span className="truncate">🔑 Chave API do Gemini (IA para Conversas e Desenhos)</span>
        </span>
        <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] font-semibold">
          <span className={hasActiveKey ? 'text-emerald-700' : 'text-amber-700'}>
            {hasActiveKey ? '✅ Ativa' : '⚠️ Sem chave'}
          </span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#6C6054]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#6C6054]" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-[#E5DDD0] space-y-2.5">
          <p className="text-[11px] text-[#5C5044] leading-relaxed">
            Use sua própria chave gratuita do Google Gemini neste navegador para conversar com IA, criar visuais e completar desenhos em parceria a qualquer momento. Sem chave, o modo local continua funcionando sem gastar ⚡.
          </p>

          {/* Direct link to Google AI Studio */}
          <a
            href={AI_STUDIO_KEY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold transition-colors"
          >
            <span>🔗 Gerar Chave Grátis no Google AI Studio</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>

          {/* Visual 3-step mini-tutorial */}
          <div className="rounded-xl bg-white/90 border border-[#E5DDD0] p-2.5 space-y-1.5">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6C6054]">
              Como pegar sua chave em 3 passos
            </p>
            <ol className="space-y-1 text-[11px] text-[#3D352E]">
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>Acesse o Google AI Studio com sua conta Google</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Clique em <strong>&quot;Create API key&quot;</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>Copie o código gerado e cole no campo abaixo</span>
              </li>
            </ol>
          </div>

          {/* Key input + Save + Remove */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <input
                type={showApiKeyText ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Cole sua chave Gemini (AIza...)"
                aria-label="Chave API do Gemini"
                className="w-full bg-white border border-[#DFD5C5] rounded-lg pl-3 pr-9 py-1.5 text-base text-[#2B2520] focus:outline-none focus:border-amber-600"
              />
              <button
                type="button"
                onClick={() => setShowApiKeyText((prev) => !prev)}
                aria-label={showApiKeyText ? 'Ocultar chave' : 'Mostrar chave'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6C6054] hover:text-[#2B2520] p-0.5 cursor-pointer"
              >
                {showApiKeyText ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={guard(handleSave)}
              className="px-3 py-2 rounded-lg bg-[#2B2520] text-[#FAF7F2] text-xs font-semibold hover:bg-[#3E352D] transition-colors cursor-pointer whitespace-nowrap"
            >
              Salvar Chave
            </button>

            {savedLocalKey && (
              <button
                type="button"
                onClick={guard(handleClear)}
                title="Remover chave salva"
                aria-label="Remover chave salva"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#DFD5C5] bg-white text-[#6C6054] hover:text-rose-700 hover:border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Remover</span>
              </button>
            )}
          </div>

          {feedback && (
            <p
              role="status"
              className={`text-[11px] font-medium ${
                feedback.ok ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
