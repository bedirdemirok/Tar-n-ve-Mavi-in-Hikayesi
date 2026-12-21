import React, { useState } from 'react';
import { X, Upload, MapPin, Calendar, ImagePlus } from 'lucide-react';

export interface NewPrincePrincessMemoryInput {
  imageDataUrl: string;
  monthYear: string;
  location: string;
  note: string;
  badge: 'Prens ve Prenses';
}

interface PrincePrincessMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitMemory: (item: NewPrincePrincessMemoryInput) => Promise<void> | void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Görsel yüklenemedi.'));
    el.src = rawDataUrl;
  });

  const maxWidth = 1280;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function PrincePrincessMemoryModal({
  isOpen,
  onClose,
  onSubmitMemory,
}: PrincePrincessMemoryModalProps) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [imageDataUrl, setImageDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [monthYear, setMonthYear] = useState(defaultMonth);
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fotoğraf işlenemedi.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageDataUrl) {
      setError('Lütfen bir fotoğraf seç.');
      return;
    }
    if (!monthYear) {
      setError('Lütfen ay ve yıl seç.');
      return;
    }
    if (!location.trim()) {
      setError('Lütfen konum gir.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await onSubmitMemory({
        imageDataUrl,
        monthYear,
        location: location.trim(),
        note: note.trim(),
        badge: 'Prens ve Prenses',
      });
      setImageDataUrl('');
      setFileName('');
      setLocation('');
      setNote('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anı eklenemedi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#121114] text-[#F5F2EB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#E2BF6B]">Prens ve Prenses</p>
            <h2 className="text-lg font-semibold">Anı Defterine Ekle</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <label className="block cursor-pointer rounded-xl border border-dashed border-zinc-700 hover:border-[#E2BF6B] bg-[#18171c] p-4 transition">
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            {imageDataUrl ? (
              <div className="space-y-2">
                <img
                  src={imageDataUrl}
                  alt="Seçilen anı"
                  className="w-full h-48 object-cover rounded-lg border border-zinc-800"
                />
                <p className="text-xs text-zinc-400 truncate">{fileName}</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center text-zinc-300">
                <ImagePlus className="w-7 h-7 text-[#E2BF6B] mb-2" />
                <span className="text-sm font-medium">Anının fotoğrafını yükle</span>
                <span className="text-xs text-zinc-500 mt-1">PNG, JPG veya WEBP</span>
              </div>
            )}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                <Calendar className="w-3.5 h-3.5 text-[#E2BF6B]" />
                Tarih (Ay / Yıl)
              </span>
              <input
                type="month"
                value={monthYear}
                onChange={(e) => setMonthYear(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-700 bg-[#18171c] px-3 py-2 text-sm text-white focus:border-[#E2BF6B] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                <MapPin className="w-3.5 h-3.5 text-[#E2BF6B]" />
                Konum
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Örn: Fethiye, Muğla"
                required
                className="w-full rounded-lg border border-zinc-700 bg-[#18171c] px-3 py-2 text-sm text-white focus:border-[#E2BF6B] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-zinc-300">Not</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Bu anıya dair kısa notunu yaz..."
              className="w-full rounded-lg border border-zinc-700 bg-[#18171c] px-3 py-2 text-sm text-white focus:border-[#E2BF6B] focus:outline-none resize-none"
            />
          </label>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white transition"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#9F1239] hover:bg-[#be123c] disabled:opacity-60 text-xs font-semibold text-white transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Yükleniyor...' : 'Yükle'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
