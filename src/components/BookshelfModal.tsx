import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Lock, Sparkles, X } from 'lucide-react';
import type { BookDefinition, BookProgressEntry, PlacedFurniture } from '../types/game';
import {
  BOOK_CATALOG,
  BOOK_CHAPTER_XP,
  BOOK_CHAPTER_FUN,
  BOOK_COMPLETE_BONUS_XP,
  countCompletedBooks,
  countOwnedBooks,
} from '../services/booksAndAchievements';
import { FURNITURE_CATALOG } from '../world/mapData';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface BookshelfModalProps {
  isOpen: boolean;
  bookshelf: PlacedFurniture | null;
  petName: string;
  bookProgress: Record<string, BookProgressEntry>;
  initialBookId?: string | null;
  onClose: () => void;
  onRequestReadBook?: (bookshelfId: string, bookId: string) => void;
  onCompleteChapterQuiz: (payload: {
    bookId: string;
    chapterNumber: number;
    correct: boolean;
  }) => void;
}

function formatCooldownMs(ms: number): string {
  const totalSec = Math.max(1, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

export const BookshelfModal: React.FC<BookshelfModalProps> = ({
  isOpen,
  bookshelf,
  petName,
  bookProgress,
  initialBookId = null,
  onClose,
  onRequestReadBook,
  onCompleteChapterQuiz,
}) => {
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizResult, setQuizResult] = useState<{ correct: boolean; message: string } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { isGuarded } = useMenuOpenGuard(
    isOpen,
    750,
    `${bookshelf?.id ?? ''}:${activeBookId ?? ''}:${quizResult ? 'res' : ''}`
  );

  useEffect(() => {
    if (!isOpen) {
      setActiveBookId(null);
      setSelectedOption(null);
      setQuizResult(null);
      return;
    }
    if (initialBookId) {
      setActiveBookId(initialBookId);
      setSelectedOption(null);
      setQuizResult(null);
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [initialBookId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeBookId) {
          setActiveBookId(null);
          setSelectedOption(null);
          setQuizResult(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, activeBookId, onClose]);

  if (!isOpen) return null;

  const shelfName = bookshelf
    ? FURNITURE_CATALOG[bookshelf.type].name
    : 'Estante de Livros';
  const ownedCount = countOwnedBooks(bookProgress);
  const completedCount = countCompletedBooks(bookProgress);

  const activeBook: BookDefinition | null =
    BOOK_CATALOG.find((b) => b.id === activeBookId) ?? null;
  const activeProg = activeBook ? bookProgress[activeBook.id] : undefined;
  const nextChapterIndex = activeProg ? Math.min(4, activeProg.chaptersRead) : 0;
  const activeChapter = activeBook ? activeBook.chapters[nextChapterIndex] : null;

  const handleAnswerOption = (idx: number) => {
    if (!activeBook || !activeChapter || quizResult) return;
    setSelectedOption(idx);
    const correct = idx === activeChapter.correctIndex;
    if (correct) {
      soundFx.playCheer();
    } else {
      soundFx.playPlace();
    }
    setQuizResult({
      correct,
      message: correct
        ? 'Compreensão certeira! Bônus extra de XP e Diversão aplicado!'
        : `Leitura registrada! A ideia principal era: "${activeChapter.options[activeChapter.correctIndex]}".`,
    });
  };

  const handleConfirmFinishChapter = () => {
    if (!activeBook || !activeChapter || !quizResult) return;
    onCompleteChapterQuiz({
      bookId: activeBook.id,
      chapterNumber: activeChapter.chapterNumber,
      correct: quizResult.correct,
    });
    setActiveBookId(null);
    setSelectedOption(null);
    setQuizResult(null);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/68 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={shelfName}
      onClick={(e) => {
        if (isGuarded()) return;
        if (e.target === e.currentTarget && !activeBookId) onClose();
      }}
    >
      <div className="w-full max-w-3xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                {shelfName}
              </h2>
              <p className="text-xs text-[#6C6054] tabular-nums">
                {ownedCount}/10 livros comprados · {completedCount}/10 concluídos (salvos para promoções)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isGuarded()) onClose();
            }}
            aria-label="Fechar estante"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          {activeBook && activeChapter ? (
            <div className="max-w-xl mx-auto bg-white border border-amber-300 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-xl">
                  <span>{activeBook.emoji}</span>
                  <span>
                    {activeBook.title} · Capítulo {activeChapter.chapterNumber}/5
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (isGuarded()) return;
                    setActiveBookId(null);
                    setSelectedOption(null);
                    setQuizResult(null);
                  }}
                  className="text-xs font-semibold text-[#6C6054] hover:text-[#2B2520] cursor-pointer"
                >
                  Voltar à Estante
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#2B2520]">
                  {activeChapter.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#4A4036] bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3.5 leading-relaxed italic">
                  “{activeChapter.excerpt}”
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-[#2B2520]">
                  Desafio de Compreensão com {petName}:
                </p>
                <p className="text-xs sm:text-sm text-[#3D352E] font-medium">
                  {activeChapter.question}
                </p>

                <div className="space-y-2 pt-1">
                  {activeChapter.options.map((opt, idx) => {
                    const chosen = selectedOption === idx;
                    const isCorrectOpt = idx === activeChapter.correctIndex;
                    let cls =
                      'bg-[#FAF7F2] border-[#DFD5C5] text-[#2B2520] hover:bg-[#EFE8DC]';
                    if (quizResult) {
                      if (isCorrectOpt) {
                        cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                      } else if (chosen) {
                        cls = 'bg-rose-50 border-rose-400 text-rose-900';
                      } else {
                        cls = 'bg-stone-50 border-stone-200 text-stone-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(quizResult)}
                        onClick={() => {
                          if (!isGuarded()) handleAnswerOption(idx);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {quizResult && (
                <div className="space-y-3 pt-2 border-t border-[#E5DDD0]">
                  <p
                    className={`text-xs font-semibold px-3 py-2 rounded-xl border ${
                      quizResult.correct
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    {quizResult.message}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isGuarded()) handleConfirmFinishChapter();
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Concluir Capítulo {activeChapter.chapterNumber}/5 (+
                    {BOOK_CHAPTER_XP + (quizResult.correct ? 6 : 0)} XP · +{BOOK_CHAPTER_FUN}% Diversão
                    {activeChapter.chapterNumber === 5 ? ` · Bônus Final +${BOOK_COMPLETE_BONUS_XP} XP!` : ''})
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#F3ECE1] border border-[#E5DDD0] rounded-2xl p-3 text-xs text-[#4A4036] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Cada livro tem <strong>5 capítulos</strong> (intervalo de 30 min entre capítulos).
                  Livros concluídos ajudam no currículo e promoções futuras!
                </span>
                <span className="font-bold text-amber-900">Compre livros na Loja da Cidade</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BOOK_CATALOG.map((book) => {
                  const prog = bookProgress[book.id] ?? {
                    owned: false,
                    chaptersRead: 0,
                    nextReadAt: 0,
                  };
                  const completed = prog.chaptersRead >= 5;
                  const cooldownMs = Math.max(0, (prog.nextReadAt || 0) - nowMs);
                  const onCooldown = prog.owned && !completed && cooldownMs > 0;
                  const progressPct = Math.round((prog.chaptersRead / 5) * 100);

                  return (
                    <div
                      key={book.id}
                      className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                        completed
                          ? 'bg-emerald-50/75 border-emerald-300'
                          : prog.owned
                            ? 'bg-white border-[#E5DDD0]'
                            : 'bg-[#F7F3EC] border-[#E5DDD0] opacity-80'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xl leading-none shrink-0" aria-hidden="true">
                              {book.emoji}
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-display font-bold text-xs sm:text-sm text-[#2B2520] leading-tight">
                                {book.title}
                              </h3>
                              <p className="text-[10.5px] font-semibold text-[#7A6E61]">
                                {book.categoryLabel}
                              </p>
                            </div>
                          </div>

                          {completed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-bold shrink-0">
                              <CheckCircle2 className="w-3 h-3" />
                              Concluído
                            </span>
                          ) : prog.owned ? (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-bold tabular-nums shrink-0">
                              Cap. {prog.chaptersRead}/5
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-200 text-stone-700 text-[10px] font-bold shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              {book.price}🪙
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-[#5C5044] leading-snug line-clamp-2">
                          {book.description}
                        </p>

                        {prog.owned && (
                          <div className="h-1.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                completed ? 'bg-emerald-600' : 'bg-amber-500'
                              }`}
                              style={{ width: `${Math.max(4, progressPct)}%` }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE2D6]">
                        <span className="text-[10.5px] text-[#6C6054] inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          +{BOOK_CHAPTER_XP} XP / cap.
                        </span>

                        {!prog.owned ? (
                          <span className="text-[11px] font-semibold text-[#7A6E61]">
                            Compre na Loja ({book.price}🪙)
                          </span>
                        ) : completed ? (
                          <span className="text-[11px] font-bold text-emerald-800">
                            5/5 Lido ✓
                          </span>
                        ) : onCooldown ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-stone-200 text-stone-700 text-[11px] font-bold tabular-nums">
                            <Clock className="w-3 h-3" />
                            {formatCooldownMs(cooldownMs)}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (isGuarded()) return;
                              if (onRequestReadBook && bookshelf) {
                                onRequestReadBook(bookshelf.id, book.id);
                                return;
                              }
                              setSelectedOption(null);
                              setQuizResult(null);
                              setActiveBookId(book.id);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Ler Cap. {prog.chaptersRead + 1}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
