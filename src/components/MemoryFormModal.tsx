import { Upload, X, Trash2 } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { MemoryCategory, MemoryEntry } from '../types';
import { getTodayIsoLocal } from '../utils/date';
import { compressImageFile } from '../utils/storage';

interface MemoryFormModalProps {
  isOpen: boolean;
  editingMemory: MemoryEntry | null;
  onClose: () => void;
  onSave: (data: Omit<MemoryEntry, 'id' | 'createdAt'>, existingId?: string) => void;
}

const CATEGORIES: MemoryCategory[] = ['İlkler', 'Seyahat', 'Günlük Anlar', 'Özel Günler'];

export function MemoryFormModal({
  isOpen,
  editingMemory,
  onClose,
  onSave,
}: MemoryFormModalProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIsoLocal());
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Günlük Anlar');
  const [story, setStory] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingMemory) {
      setTitle(editingMemory.title);
      setDate(editingMemory.date);
      setLocation(editingMemory.location);
      setCategory(editingMemory.category);
      setStory(editingMemory.story);
      const existing =
        editingMemory.imageUrls && editingMemory.imageUrls.length > 0
          ? editingMemory.imageUrls
          : editingMemory.imageUrl
            ? [editingMemory.imageUrl]
            : [];
      setImageUrls(existing);
      setIsFavorite(editingMemory.isFavorite);
    } else {
      setTitle('');
      setDate(getTodayIsoLocal());
      setLocation('');
      setCategory('Günlük Anlar');
      setStory('');
      setImageUrls([]);
      setIsFavorite(false);
    }
    setUploadError('');
  }, [isOpen, editingMemory]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadError('');
    setIsUploading(true);
    try {
      const compressedList = await Promise.all(files.map((file) => compressImageFile(file)));
      // En az bir görsel başarılıysa kaydet, başarısız olanlar atla
      const successfulList = compressedList.filter((url, idx) => {
        const success = url && url.length > 0 && url.startsWith('data:image');
        if (!success) setUploadError(`${idx + 1}. fotoğraf işlenemedi, atlandı.`);
        return success;
      });
      setImageUrls((prev) => [...prev, ...successfulList]);
      if (successfulList.length === 0 && files.length > 0) {
        setUploadError('Tüm fotoğraflar işlenemedi. Lütfen farklı görseller deneyin.');
      }
    } catch (err) {
      setUploadError('Fotoğraflar işlenirken bir hata oluştu.');
      console.error('Image compression error:', err);
    } finally {
      setIsUploading(false);
    }
  }

  function removeImageAt(index: number) {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || !date || !story.trim()) return;
    const cleanedUrls = imageUrls.map((u) => u.trim()).filter(Boolean);
    // En az bir görsel varsa imageUrl'ı ayarla, yoksa boş bırak (placeholder gösterecek)
    const imageUrl = cleanedUrls.length > 0 ? cleanedUrls[0] : '';
    onSave(
      {
        title: cleanTitle,
        date,
        location: location.trim() || 'Belirtilmedi',
        category,
        story: story.trim(),
        imageUrl,
        imageUrls: cleanedUrls,
        isFavorite,
      },
      editingMemory?.id,
    );
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#141316] text-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-[#141316]/95 px-6 py-4 backdrop-blur-sm">
          <h2 className="font-serif text-xl">
            {editingMemory ? 'Anıyı Düzenle' : 'Yeni Anı Ekle'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Başlık
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Anı başlığını elle girin..."
              className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-4 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Tarih
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Konum
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Şehir / Mekân"
                className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Fotoğraflar (İsteğe Bağlı — Birden Fazla Seçilebilir)
              </label>
              {imageUrls.length > 0 && (
                <span className="text-xs text-[#E2BF6B]">{imageUrls.length} fotoğraf</span>
              )}
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-[#0d0c0e] px-4 py-5 text-center transition hover:border-[#E2BF6B]">
              <Upload className="mb-2 h-5 w-5 text-[#E2BF6B]" />
              <span className="text-sm text-zinc-200">
                {isUploading ? 'Fotoğraflar işleniyor...' : 'Fotoğraf Seç veya Ekle'}
              </span>
              <span className="mt-1 text-xs text-zinc-500">
                Birden fazla görsel ekleyebilirsiniz; boş bırakıp da kaydedebilirsiniz.
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {uploadError && <p className="mt-1.5 text-xs text-rose-400">{uploadError}</p>}

            {imageUrls.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {imageUrls.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 24)}`}
                    className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-black"
                  >
                    <img
                      src={src}
                      alt={`Fotoğraf ${idx + 1}`}
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImageAt(idx)}
                      className="absolute right-2 top-2 rounded-lg bg-black/75 p-1.5 text-zinc-200 transition hover:bg-rose-600 hover:text-white"
                      aria-label={`Fotoğraf ${idx + 1} kaldır`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-400">
              Hikâye
            </label>
            <textarea
              required
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Anıyı yazın..."
              className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-4 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900 text-[#E2BF6B]"
            />
            Favorilere ekle
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="rounded-xl bg-[#E2BF6B] px-5 py-2 text-sm font-medium text-black transition hover:bg-[#ebd08a] disabled:opacity-50"
            >
              {editingMemory ? 'Değişiklikleri Kaydet' : 'Anıyı Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}