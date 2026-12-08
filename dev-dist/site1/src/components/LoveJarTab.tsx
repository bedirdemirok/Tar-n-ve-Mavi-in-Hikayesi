import { Plus, Shuffle, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { CoupleProfile, LoveNote } from '../types';
import { formatTurkishDate } from '../utils/date';

interface LoveJarTabProps {
  notes: LoveNote[];
  profile: CoupleProfile;
  canEdit: boolean;
  onAddNote: (note: Omit<LoveNote, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
}

export function LoveJarTab({
  notes,
  profile,
  canEdit,
  onAddNote,
  onDeleteNote,
}: LoveJarTabProps) {
  const [activeNoteId, setActiveNoteId] = useState<string | null>(() =>
    notes.length > 0 ? notes[Math.floor(Math.random() * notes.length)].id : null
  );
  const [showAll, setShowAll] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState(profile.partnerTwoName);

  const activeNote = notes.find((n) => n.id === activeNoteId) || notes[0] || null;

  function handleDrawRandom() {
    if (notes.length === 0) return;
    if (notes.length === 1) {
      setActiveNoteId(notes[0].id);
      return;
    }
    const pool = notes.filter((n) => n.id !== activeNote?.id);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setActiveNoteId(picked.id);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !text.trim()) return;
    onAddNote({
      text: text.trim(),
      author: author.trim() || profile.partnerTwoName,
    });
    setText('');
    setShowForm(false);
  }

  return (
    <div className="space-y-8">
      {/* Spotlight Drawn Note */}
      <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
          <div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              Sevgi Kavanozu
            </h3>
            <p className="text-sm text-zinc-400 mt-1">
              Kavanozda şu an <span className="font-mono tabular-nums font-medium text-[#E2BF6B]">{notes.length}</span> adet not birikmiş durumda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDrawRandom}
              disabled={notes.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Kavanozdan Not Çek</span>
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-zinc-200 text-sm font-medium hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{showForm ? 'Formu Kapat' : 'Not Ekle'}</span>
              </button>
            )}
          </div>
        </div>

        {activeNote ? (
          <div className="py-8 max-w-2xl">
            <p className="text-xs text-[#E2BF6B] font-mono tabular-nums mb-3">
              {activeNote.author} · {formatTurkishDate(activeNote.createdAt)}
            </p>
            <blockquote className="font-serif italic text-2xl sm:text-3xl text-[#F5F2EB] leading-relaxed">
              “{activeNote.text}”
            </blockquote>
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="font-serif text-xl text-zinc-300">
              Kavanoz henüz boş. İlk sevgi notunu şimdi bırakabilirsiniz.
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="text-xs font-medium text-zinc-300 hover:text-[#E2BF6B] underline underline-offset-4 transition-colors py-1 cursor-pointer"
          >
            {showAll ? 'Tüm Notları Gizle' : `Tüm Notları Gör (${notes.length})`}
          </button>
        </div>
      </div>

      {/* Add Note Form */}
      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kavanoza Bırakılacak Not
              </label>
              <input
                type="text"
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Örn: Gülüşün hâlâ en sevdiğim manzara."
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kimden
              </label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer"
            >
              Kavanoza Ekle
            </button>
          </div>
        </form>
      )}

      {/* Optional Full Note Archive */}
      {showAll && notes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes.map((note) => (
            <article
              key={note.id}
              className="rounded-2xl border border-zinc-800 bg-[#141316] p-5 flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-zinc-400 font-mono tabular-nums mb-1.5">
                  {note.author} · {formatTurkishDate(note.createdAt)}
                </p>
                <p className="font-serif text-lg text-[#F5F2EB] leading-relaxed">
                  “{note.text}”
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  aria-label="Notu sil"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
