import { CheckCircle2, MessageSquarePlus, RefreshCw, Send, Shield, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { VisitorNote, VisitorNoteCategory } from '../types';

interface VisitorNotesSectionProps {
  canEdit: boolean;
  visitorNotes: VisitorNote[];
  isLoadingVisitorNotes: boolean;
  onSubmitNote: (payload: {
    authorName: string;
    category: VisitorNoteCategory;
    message: string;
  }) => Promise<VisitorNote>;
  onRefreshVisitorNotes: () => void;
  onDeleteVisitorNote: (id: string) => void;
}

const CATEGORIES: VisitorNoteCategory[] = ['Öneri', 'Tebrik & Mesaj', 'Fikir & İstek'];

export function VisitorNotesSection({
  canEdit,
  visitorNotes,
  isLoadingVisitorNotes,
  onSubmitNote,
  onRefreshVisitorNotes,
  onDeleteVisitorNote,
}: VisitorNotesSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [category, setCategory] = useState<VisitorNoteCategory>('Öneri');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [sessionNotes, setSessionNotes] = useState<VisitorNote[]>([]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    setSuccessMessage('');
    setErrorMessage('');
    try {
      const created = await onSubmitNote({
        authorName: authorName.trim(),
        category,
        message: trimmed,
      });
      setSessionNotes((prev) => [created, ...prev]);
      setMessage('');
      setAuthorName('');
      setSuccessMessage('Öneri notunuz Bedir & Birgül’e iletildi.');
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Notunuz şu an gönderilemedi. Lütfen bağlantınızı kontrol edip tekrar deneyin.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section id="oneri-notu" className="border-t border-zinc-800/80 bg-[#09090B]/75">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#E2BF6B]">
              05 · Ziyaretçi Köşesi
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
              Ziyaretçi Öneri ve Not Kutusu
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Anı defterimizi gezerken aklınıza gelen bir öneriyi, güzel bir dileği ya da bizim için yeni bir fikri giriş yapmadan aşağıdan bırakabilirsiniz. Gönderilen notlar yalnızca yönetici tarafından görülür.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#141316] text-xs text-zinc-400 shrink-0">
            <Shield className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
            <span>Gizli &amp; Yalnızca Yönetici Okur</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Visitor Suggestion Submission Card */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-[#141316] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#9F1239]/20 border border-[#E2BF6B]/30 flex items-center justify-center text-[#E2BF6B]">
                <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                  Öneri veya Not Bırak
                </h3>
                <p className="text-xs text-zinc-400">
                  İsim yazmak isteğe bağlıdır; boş bırakırsanız Anonim Ziyaretçi olarak iletilir.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="visitor-note-author"
                className="block text-xs font-medium text-zinc-300"
              >
                Adınız / Rumuzunuz (İsteğe Bağlı)
              </label>
              <input
                id="visitor-note-author"
                type="text"
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Örn: Bir arkadaşınız (boş bırakılırsa Anonim Ziyaretçi)"
                className="w-full rounded-lg border border-zinc-800 bg-[#0A090B] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#E2BF6B]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-zinc-300">Not Türü</span>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#9F1239] text-white border border-[#BE123C]'
                          : 'bg-[#0A090B] text-zinc-400 border border-zinc-800 hover:text-[#F5F2EB]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="visitor-note-message"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Öneriniz veya Mesajınız
                </label>
                <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                  {message.trim().length}/1000
                </span>
              </div>
              <textarea
                id="visitor-note-message"
                required
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Siteyle ilgili önerinizi, bir mekân tavsiyenizi veya güzel bir notunuzu yazabilirsiniz..."
                className="w-full rounded-lg border border-zinc-800 bg-[#0A090B] px-3.5 py-3 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#E2BF6B] resize-y"
              />
            </div>

            {successMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-emerald-800/60 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={!message.trim() || isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-xs sm:text-sm font-medium hover:bg-[#BE123C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Gönderiliyor...' : 'Notu Gönder'}</span>
              </button>
            </div>
          </form>

          {/* Right column: Session confirmation for visitor OR Owner Inbox */}
          <div className="lg:col-span-5 space-y-4">
            {canEdit ? (
              <div className="rounded-2xl border border-[#E2BF6B]/30 bg-[#141316] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                      Gelen Öneri Notları ({visitorNotes.length})
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Yalnızca Bedir’in Google hesabına görünür.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isLoadingVisitorNotes}
                    onClick={onRefreshVisitorNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#0A090B] text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isLoadingVisitorNotes ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Yenile</span>
                  </button>
                </div>

                {visitorNotes.length === 0 ? (
                  <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-6 text-center text-xs text-zinc-400">
                    Henüz ziyaretçilerden gelen bir öneri notu yok.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {visitorNotes.map((note) => (
                      <article
                        key={note.id}
                        className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-[#F5F2EB] truncate">
                                {note.authorName}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#9F1239]/20 border border-[#9F1239]/40 text-[10px] font-medium text-[#E2BF6B]">
                                {note.category}
                              </span>
                            </div>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {note.createdAt
                                ? new Date(note.createdAt).toLocaleString('tr-TR')
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteVisitorNote(note.id)}
                            aria-label="Öneri notunu sil"
                            className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                          {note.message}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-4">
                <h3 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                  Notunuz Nasıl İletilir?
                </h3>
                <ul className="space-y-2.5 text-xs text-zinc-400 leading-relaxed">
                  <li>
                    • Önerileriniz doğrudan anı defterinin yönetici kutusuna güvenle kaydedilir.
                  </li>
                  <li>
                    • Diğer ziyaretçiler yazdığınız notu göremez; yalnızca Bedir okuyabilir.
                  </li>
                  <li>
                    • İsterseniz adınızı yazabilir ya da tamamen anonim kalabilirsiniz.
                  </li>
                </ul>

                {sessionNotes.length > 0 && (
                  <div className="pt-3 border-t border-zinc-800 space-y-2.5">
                    <p className="text-xs font-medium text-[#E2BF6B]">
                      Bu Oturumda Gönderdikleriniz ({sessionNotes.length})
                    </p>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {sessionNotes.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-zinc-800 bg-[#0A090B] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-[#F5F2EB]">{item.authorName}</span>
                            <span className="text-[#E2BF6B]">{item.category}</span>
                          </div>
                          <p className="text-xs text-zinc-300 whitespace-pre-wrap">{item.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
