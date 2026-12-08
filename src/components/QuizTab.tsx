import { CheckCircle2, HelpCircle, Plus, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { QuizQuestion } from '../types';

interface QuizTabProps {
  questions: QuizQuestion[];
  onAddQuestion: (question: Omit<QuizQuestion, 'id'>) => void;
  onDeleteQuestion: (id: string) => void;
}

export function QuizTab({
  questions,
  onAddQuestion,
  onDeleteQuestion,
}: QuizTabProps) {
  const [mode, setMode] = useState<'play' | 'manage'>('play');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  // Add question state
  const [questionText, setQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');

  const safeIdx = currentIdx < questions.length ? currentIdx : 0;
  const currentQuestion = questions[safeIdx] || null;

  function handleSelectOption(idx: number) {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  }

  function handleNext() {
    if (safeIdx + 1 >= questions.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setSelectedOption(null);
  }

  function handleRestart() {
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setIsFinished(false);
  }

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    const options = [optA.trim(), optB.trim(), optC.trim(), optD.trim()];
    if (!questionText.trim() || options.some((o) => !o)) return;
    onAddQuestion({
      question: questionText.trim(),
      options,
      correctIndex,
      explanation: explanation.trim() || 'İkinizin ortak hafızasından bir detay!',
    });
    setQuestionText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIndex(0);
    setExplanation('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
            İkinize Özel Quiz
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            Birbirinizi ve hikâyenizi ne kadar iyi hatırlıyorsunuz? İstediğiniz yeni soruları ekleyebilirsiniz.
          </p>
        </div>

        <div
          role="group"
          aria-label="Quiz modu"
          className="inline-flex items-center p-1 rounded-lg bg-[#141316] border border-zinc-800 self-start sm:self-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => {
              setMode('play');
              handleRestart();
            }}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'play'
                ? 'bg-zinc-800 text-[#F5F2EB]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Quizi Oyna
          </button>
          <button
            type="button"
            onClick={() => setMode('manage')}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'manage'
                ? 'bg-zinc-800 text-[#F5F2EB]'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Soruları Yönet ({questions.length})
          </button>
        </div>
      </div>

      {mode === 'play' ? (
        questions.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-10 text-center">
            <p className="font-serif text-2xl text-[#F5F2EB] mb-2">
              Henüz hiç quiz sorusu eklenmemiş
            </p>
            <button
              type="button"
              onClick={() => setMode('manage')}
              className="mt-3 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              Soru Ekle
            </button>
          </div>
        ) : isFinished ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-8 sm:p-10 text-center max-w-2xl mx-auto">
            <p className="text-xs font-mono tabular-nums text-[#E2BF6B] font-medium mb-2">
              Test Tamamlandı
            </p>
            <h4 className="font-serif text-4xl font-semibold text-[#F5F2EB] font-mono tabular-nums mb-3">
              {questions.length} Soruda {score} Doğru
            </h4>
            <p className="text-base text-zinc-300 leading-relaxed mb-6">
              {score === questions.length
                ? 'Kusursuz hafıza! Birgül & Bedir hikâyesinin her detayını eksiksiz hatırlıyorsunuz.'
                : score >= Math.ceil(questions.length / 2)
                ? 'Harika bir sonuç! Küçük detayları anı defterinden tazeleyip tam puana ulaşabilirsiniz.'
                : 'Güzel bir başlangıç! Birlikte Anı Defteri sayfalarına yeniden göz atmak için harika bir bahane.'}
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Tekrar Çöz</span>
            </button>
          </div>
        ) : (
          currentQuestion && (
            <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 sm:p-8 max-w-3xl mx-auto">
              <div className="flex items-center justify-between gap-4 mb-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#E2BF6B]">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Soru {safeIdx + 1} / {questions.length}
                  </span>
                </span>
                <span className="text-xs font-mono tabular-nums text-zinc-400">
                  Skor: {score}
                </span>
              </div>

              <h4 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB] mb-6">
                {currentQuestion.question}
              </h4>

              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isAnswered = selectedOption !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isSelected = idx === selectedOption;

                  let buttonClass =
                    'border-zinc-800 bg-[#0A090B] text-zinc-200 hover:border-zinc-600';
                  if (isAnswered) {
                    if (isCorrect) {
                      buttonClass =
                        'border-emerald-600 bg-emerald-950/60 text-emerald-200 font-medium';
                    } else if (isSelected) {
                      buttonClass = 'border-[#9F1239] bg-rose-950/60 text-rose-200';
                    } else {
                      buttonClass = 'border-zinc-800/60 bg-[#0A090B]/50 text-zinc-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      disabled={isAnswered}
                      className={`w-full text-left px-4 py-3.5 min-h-[48px] rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${buttonClass}`}
                    >
                      <span>{option}</span>
                      {isAnswered && isCorrect && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      {isAnswered && isSelected && !isCorrect && (
                        <XCircle
                          className="w-4 h-4 text-rose-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-6 pt-5 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {safeIdx + 1 >= questions.length ? 'Sonucu Gör' : 'Sonraki Soru'}
                  </button>
                </div>
              )}
            </div>
          )
        )
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleAddSubmit}
            className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-4"
          >
            <h4 className="font-serif text-xl font-semibold text-[#F5F2EB]">
              Yeni Quiz Sorusu Ekle
            </h4>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Soru
              </label>
              <input
                type="text"
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Örn: İlk birlikte izlediğimiz film hangisiydi?"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'Seçenek A', value: optA, setter: setOptA, idx: 0 },
                { label: 'Seçenek B', value: optB, setter: setOptB, idx: 1 },
                { label: 'Seçenek C', value: optC, setter: setOptC, idx: 2 },
                { label: 'Seçenek D', value: optD, setter: setOptD, idx: 3 },
              ].map((opt) => (
                <div key={opt.idx} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-300">{opt.label}</label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
                      <input
                        type="radio"
                        name="correct-option"
                        checked={correctIndex === opt.idx}
                        onChange={() => setCorrectIndex(opt.idx)}
                        className="accent-[#9F1239]"
                      />
                      <span>Doğru cevap</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={opt.value}
                    onChange={(e) => opt.setter(e.target.value)}
                    className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Cevap Açıklaması (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Cevap seçildikten sonra görünecek küçük not"
                  className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Soruyu Ekle</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {questions.map((q, index) => (
              <div
                key={q.id}
                className="rounded-2xl border border-zinc-800 bg-[#141316] p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#E2BF6B] font-mono tabular-nums mb-1">
                    Soru {index + 1} · Doğru Cevap: {q.options[q.correctIndex]}
                  </p>
                  <p className="font-serif text-xl font-semibold text-[#F5F2EB]">
                    {q.question}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteQuestion(q.id)}
                  aria-label="Soruyu sil"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
