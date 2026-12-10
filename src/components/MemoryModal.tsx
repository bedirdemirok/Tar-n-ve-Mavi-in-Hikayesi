import { Heart, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MemoryEntry } from '../types';
import { formatTurkishMonthYear } from '../utils/date';

interface MemoryModalProps {
  memory: MemoryEntry | null;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (memory: MemoryEntry) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function MemoryModal({
  memory,
  canEdit,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
}: MemoryModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    setImgFailed(false);
    setConfirmDelete(false);
    setSelectedImageIndex(0);
  }, [memory?.id]);

  useEffect(() => {
    if (!memory) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [memory, onClose]);

  if (!memory) return null;

  const imageUrls = Array.from(new Set([
    memory.imageUrl,
    ...(memory.imageUrls || []),
  ].filter((url): url is string => Boolean(url))));
  const selectedImageUrl = imageUrls[selectedImageIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#121113]/95 border-b border-zinc-800">
          <p className="text-xs text-zinc-400 font-mono tabular-nums truncate">
            {formatTurkishMonthYear(memory.date)} · {memory.location} · {memory.category}
          </p>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {selectedImageUrl && !imgFailed && (
          <div className="w-full bg-[#0B0A0C] border-b border-zinc-800">
            <div className="max-h-[520px] overflow-hidden flex items-center justify-center">
              <img
                src={selectedImageUrl}
                alt={`${memory.title} · Fotoğraf ${selectedImageIndex + 1}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full max-h-[520px] object-contain"
              />
            </div>
            {imageUrls.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3" aria-label="Hikaye fotoğrafları">
                {imageUrls.map((imageUrl, index) => (
                  <button
                    key={imageUrl}
                    type="button"
                    onClick={() => {
                      setSelectedImageIndex(index);
                      setImgFailed(false);
                    }}
                    aria-label={`Fotoğraf ${index + 1} / ${imageUrls.length}`}
                    aria-pressed={selectedImageIndex === index}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                      selectedImageIndex === index
                        ? 'border-[#E2BF6B]'
                        : 'border-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    <img
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="p-6 sm:p-8">
          <h2
            id="memory-modal-title"
            className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mb-4"
          >
            {memory.title}
          </h2>

          <p className="text-base text-zinc-300 leading-relaxed whitespace-pre-line max-w-prose">
            {memory.story}
          </p>

          {canEdit && (
            <div className="mt-8 pt-6 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onToggleFavorite(memory.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#18161B] text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    memory.isFavorite ? 'fill-[#E11D48] text-[#E11D48]' : 'text-zinc-400'
                  }`}
                />
                <span>{memory.isFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(memory)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#18161B] text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Düzenle</span>
                </button>

                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(memory.id);
                        onClose();
                      }}
                      className="px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                    >
                      Kalıcı Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#18161B] text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#18161B] text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sil</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
