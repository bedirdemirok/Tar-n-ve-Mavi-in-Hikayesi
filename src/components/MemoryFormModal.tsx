import { Upload, X } from 'lucide-react';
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
  const [imageUrl, setImageUrl] = useState('');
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
      setImageUrl(editingMemory.imageUrl || '');
      setIsFavorite(editingMemory.isFavorite);
    } else {
      setTitle('');
      setDate(getTodayIsoLocal());
      setLocation('');
      setCategory('Günlük Anlar');
      setStory('');
      setImageUrl('');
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
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setIsUploading(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      setUploadError('Fotoğraf işlenemedi. Lütfen başka bir görsel seçin.');
    } finally {
      setIsUploading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !date || !story.trim()) return;
    const trimmedImageUrl = imageUrl.trim();
    if (!trimmedImageUrl) {
      setUploadError('Bir hikâye eklemek için önce fotoğraf yükleyin.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        date,
        location: location.trim() || 'Belirtilmedi',
        category,
        story: story.trim(),
        imageUrl: trimmedImageUrl,
        ...(editingMemory?.imageUrls ? { imageUrls: editingMemory.imageUrls } : {}),
        isFavorite,
      },
      editingMemory?.id
    );
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-zinc-800">
          <h2 id="memory-form-title" className="font-serif text-2xl font-semibold text-[#F5F2EB]">
            {editingMemory ? 'Anıyı Düzenle' : 'Yeni Anı Ekle'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Anı Başlığı
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Boğaz kenarında gece yürüyüşü"
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Tarih
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Konum
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Örn: Kadıköy, İstanbul"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Kategori
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#9F1239] text-white'
                      : 'bg-[#0A090B] border border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Fotoğraf (zorunlu)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{isUploading ? 'Yükleniyor...' : 'Fotoğraf Seç'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={
                  imageUrl.startsWith('data:')
                    ? 'Cihazdan fotoğraf yüklendi'
                    : 'veya görsel bağlantısı yapıştırın'
                }
                className="flex-1 px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            {uploadError && <p className="text-xs text-rose-400 mt-1.5">{uploadError}</p>}
            {imageUrl && (
              <div className="mt-3 relative rounded-xl overflow-hidden border border-zinc-800 bg-[#0A090B] h-36">
                <img
                  src={imageUrl}
                  alt="Anı önizleme"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-md bg-black/80 text-white text-xs hover:bg-black cursor-pointer"
                >
                  Kaldır
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Hikâyesi / Notunuz
            </label>
            <textarea
              required
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="O gün neler yaşandı, aklınızda en çok ne kaldı?"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 leading-relaxed focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="w-4 h-4 accent-[#9F1239] rounded"
            />
            <span>Favori anılar arasında göster</span>
          </label>

          <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[42px] rounded-lg border border-zinc-700 bg-[#1A181D] text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              {editingMemory ? 'Değişiklikleri Kaydet' : 'Deftere Ekle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
