import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { X, Upload, Calendar, MapPin, Tag, Sparkles, Trash2 } from 'lucide-react';
import { Memory, MemoryCategory, JournalProfile } from '../types';

export interface MemoryFormSubmitInput {
  id?: string;
  title: string;
  date: string;
  location: string;
  category: MemoryCategory;
  story: string;
  imageUrl?: string;
  imageUrls: string[];
}

interface MemoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: MemoryFormSubmitInput) => void;
  editingMemory?: Memory | null;
  profile: JournalProfile;
}

const CATEGORIES: MemoryCategory[] = ['İlkler', 'Seyahat', 'Günlük Anlar', 'Özel Günler'];

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Görsel okunamadı.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

export function MemoryFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingMemory,
  profile,
}: MemoryFormModalProps) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Günlük Anlar');
  const [story, setStory] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setUploadError('');
    if (editingMemory) {
      setTitle(editingMemory.title || '');
      setDate(editingMemory.date || '');
      setLocation(editingMemory.location || '');
      setCategory(editingMemory.category || 'Günlük Anlar');
      setStory(editingMemory.story || '');
      const existingImages =
        editingMemory.imageUrls && editingMemory.imageUrls.length > 0
          ? editingMemory.imageUrls
          : editingMemory.imageUrl
            ? [editingMemory.imageUrl]
            : [];
      setImageUrls(existingImages);
    } else {
      setTitle('');
      setDate(new Date().toISOString().slice(0, 10));
      setLocation('');
      setCategory('Günlük Anlar');
      setStory('');
      setImageUrls([]);
    }
  }, [isOpen, editingMemory]);

  if (!isOpen) return null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadError('');
    setIsUploading(true);
    try {
      const processed = await Promise.all(files.map((file) => readImageAsDataUrl(file)));
      setImageUrls((prev) => [...prev, ...processed]);
    } catch {
      setUploadError('Fotoğraflardan biri işlenemedi. Lütfen başka bir görsel seçin.');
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
    if (!cleanTitle) {
      setUploadError('Lütfen anı için bir başlık girin.');
      return;
    }
    setUploadError('');
    onSubmit({
      id: editingMemory?.id,
      title: cleanTitle,
      date,
      location: location.trim(),
      category,
      story: story.trim(),
      imageUrl: imageUrls[0],
      imageUrls,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-[#141316] text-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-[#141316]/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#E2BF6B]" />
            <h2 className="font-serif text-xl">
              {editingMemory ? 'Anıyı Düzenle' : `${profile.partnerOneName} & ${profile.partnerTwoName} — Yeni Anı`}
            </h2>
          </div>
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
              placeholder="Örn: İlk kahve buluşmamız"
              className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-4 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <Calendar className="h-3.5 w-3.5" /> Tarih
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
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <MapPin className="h-3.5 w-3.5" /> Konum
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
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <Tag className="h-3.5 w-3.5" /> Kategori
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
                <span className="text-xs text-[#E2BF6B]">{imageUrls.length} fotoğraf seçildi</span>
              )}
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-[#0d0c0e] px-4 py-5 text-center transition hover:border-[#E2BF6B]">
              <Upload className="mb-2 h-5 w-5 text-[#E2BF6B]" />
              <span className="text-sm text-zinc-200">
                {isUploading ? 'Fotoğraflar işleniyor...' : 'Fotoğraf Seç veya Ekle'}
              </span>
              <span className="mt-1 text-xs text-zinc-500">
                Birden fazla görsel seçebilirsiniz; boş bırakıp da kaydedebilirsiniz.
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
                      alt={`Seçilen fotoğraf ${idx + 1}`}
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
              placeholder="O anı detaylarıyla yazın..."
              className="w-full rounded-xl border border-zinc-800 bg-[#0d0c0e] px-4 py-2.5 text-sm text-white outline-none transition focus:border-[#E2BF6B]"
            />
          </div>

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