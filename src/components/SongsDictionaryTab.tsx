import { BookOpen, ExternalLink, Music2, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { DictionaryTerm, SongItem } from '../types';

interface SongsDictionaryTabProps {
  songs: SongItem[];
  dictionary: DictionaryTerm[];
  canEdit: boolean;
  onAddSong: (song: Omit<SongItem, 'id' | 'createdAt'>) => void;
  onDeleteSong: (id: string) => void;
  onAddTerm: (term: Omit<DictionaryTerm, 'id' | 'createdAt'>) => void;
  onDeleteTerm: (id: string) => void;
}

export function SongsDictionaryTab({
  songs,
  dictionary,
  canEdit,
  onAddSong,
  onDeleteSong,
  onAddTerm,
  onDeleteTerm,
}: SongsDictionaryTabProps) {
  const [showSongForm, setShowSongForm] = useState(false);
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [songNote, setSongNote] = useState('');
  const [songUrl, setSongUrl] = useState('');

  const [showTermForm, setShowTermForm] = useState(false);
  const [term, setTerm] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');

  function handleSongSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !songTitle.trim() || !artist.trim()) return;
    onAddSong({
      title: songTitle.trim(),
      artist: artist.trim(),
      note: songNote.trim() || 'İkimiz için özel bir parça.',
      url: songUrl.trim() || undefined,
    });
    setSongTitle('');
    setArtist('');
    setSongNote('');
    setSongUrl('');
    setShowSongForm(false);
  }

  function handleTermSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !term.trim() || !meaning.trim()) return;
    onAddTerm({
      term: term.trim(),
      meaning: meaning.trim(),
      example: example.trim() || undefined,
    });
    setTerm('');
    setMeaning('');
    setExample('');
    setShowTermForm(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* Left Column: Songs */}
      <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Music2 className="w-5 h-5 text-[#E2BF6B]" aria-hidden="true" />
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
                Şarkılarımız
              </h3>
              <p className="text-xs text-zinc-400 font-mono tabular-nums">
                {songs.length} parça
              </p>
            </div>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowSongForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showSongForm ? 'Kapat' : 'Şarkı Ekle'}</span>
            </button>
          )}
        </div>

        {canEdit && showSongForm && (
          <form onSubmit={handleSongSubmit} className="space-y-3 pb-4 border-b border-zinc-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder="Şarkı adı"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
              <input
                type="text"
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Sanatçı"
                className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <input
              type="text"
              value={songNote}
              onChange={(e) => setSongNote(e.target.value)}
              placeholder="Bu şarkı size neyi hatırlatıyor?"
              className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={songUrl}
                onChange={(e) => setSongUrl(e.target.value)}
                placeholder="Spotify / YouTube linki (isteğe bağlı)"
                className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
              <button
                type="submit"
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] shrink-0 cursor-pointer"
              >
                Ekle
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-zinc-800">
          {songs.map((song, idx) => (
            <div
              key={song.id}
              className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-[#E2BF6B] font-mono tabular-nums mb-1">
                  {String(idx + 1).padStart(2, '0')} · {song.artist}
                </p>
                <h4 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                  {song.title}
                </h4>
                <p className="text-sm text-zinc-300 mt-1 leading-relaxed">{song.note}</p>
                {song.url && (
                  <a
                    href={song.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:underline mt-2"
                  >
                    <span>Dinle</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onDeleteSong(song.id)}
                  aria-label={`${song.title} şarkısını sil`}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: Private Couple Dictionary */}
      <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#E2BF6B]" aria-hidden="true" />
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
                Özel Sözlüğümüz
              </h3>
              <p className="text-xs text-zinc-400 font-mono tabular-nums">
                {dictionary.length} kelime ve şaka
              </p>
            </div>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowTermForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showTermForm ? 'Kapat' : 'Kelime Ekle'}</span>
            </button>
          )}
        </div>

        {canEdit && showTermForm && (
          <form onSubmit={handleTermSubmit} className="space-y-3 pb-4 border-b border-zinc-800">
            <input
              type="text"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Kelime, lakap veya özel şaka"
              className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
            />
            <input
              type="text"
              required
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="Sizin için anlamı"
              className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={example}
                onChange={(e) => setExample(e.target.value)}
                placeholder="Örnek cümle (isteğe bağlı)"
                className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
              <button
                type="submit"
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] shrink-0 cursor-pointer"
              >
                Ekle
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-zinc-800">
          {dictionary.map((entry) => (
            <div
              key={entry.id}
              className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <h4 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                  {entry.term}
                </h4>
                <p className="text-sm text-zinc-300 mt-1 leading-relaxed">{entry.meaning}</p>
                {entry.example && (
                  <p className="text-xs italic text-zinc-400 mt-1.5">{entry.example}</p>
                )}
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onDeleteTerm(entry.id)}
                  aria-label={`${entry.term} kelimesini sil`}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
