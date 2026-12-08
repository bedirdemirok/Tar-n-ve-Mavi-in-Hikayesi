import { Lock, MailOpen, Upload, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { CoupleProfile, TimeCapsule } from '../types';
import { formatTurkishDate, getTodayIsoLocal } from '../utils/date';
import { compressImageFile } from '../utils/storage';

interface CreateCapsuleModalProps {
  isOpen: boolean;
  profile: CoupleProfile;
  onClose: () => void;
  onSave: (capsule: Omit<TimeCapsule, 'id' | 'createdAt' | 'isOpened'>) => void;
}

export function CreateCapsuleModal({
  isOpen,
  profile,
  onClose,
  onSave,
}: CreateCapsuleModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState(profile.partnerTwoName);
  const [recipient, setRecipient] = useState(profile.partnerOneName);
  const [unlockDate, setUnlockDate] = useState('');
  const [hint, setHint] = useState('');
  const [message, setMessage] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setAuthor(profile.partnerTwoName);
    setRecipient(profile.partnerOneName);
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const y = nextYear.getFullYear();
    const m = String(nextYear.getMonth() + 1).padStart(2, '0');
    const d = String(nextYear.getDate()).padStart(2, '0');
    setUnlockDate(`${y}-${m}-${d}`);
    setHint('');
    setMessage('');
    setImageUrl('');
    setUploadError('');
  }, [isOpen, profile.partnerOneName, profile.partnerTwoName]);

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
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      setUploadError('Fotoğraf yüklenemedi.');
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !unlockDate || !message.trim()) return;
    onSave({
      title: title.trim(),
      author: author.trim() || profile.partnerTwoName,
      recipient: recipient.trim() || profile.partnerOneName,
      unlockDate,
      hint: hint.trim() || undefined,
      imageUrl: imageUrl || undefined,
      message: message.trim(),
    });
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-capsule-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-zinc-800">
          <h2 id="create-capsule-title" className="font-serif text-2xl font-semibold text-[#F5F2EB]">
            Zaman Kapsülü Mühürle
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
              Kapsül Başlığı
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: 8. Yıldönümümüze Mektup"
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kime
              </label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Açılış Tarihi
              </label>
              <input
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
              <p className="text-[11px] text-zinc-400 mt-1">
                Bugün ({formatTurkishDate(getTodayIsoLocal())}) veya önceki bir tarih seçerseniz hemen açılabilir.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Dış Zarf İpucu (İsteğe Bağlı)
              </label>
              <input
                type="text"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="Örn: Kahveleri koyunca aç"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Geleceğe Mektup
            </label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Gelecekteki kendinize ve sevgilinize ne söylemek istersiniz?"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 leading-relaxed focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Kapsüle Fotoğraf Ekle (İsteğe Bağlı)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fotoğraf Seç</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="px-3 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                >
                  Fotoğrafı Kaldır
                </button>
              )}
            </div>
            {uploadError && <p className="text-xs text-rose-400 mt-1.5">{uploadError}</p>}
            {imageUrl && (
              <div className="mt-3 rounded-xl overflow-hidden border border-zinc-800 bg-[#0A090B] h-32">
                <img
                  src={imageUrl}
                  alt="Kapsül fotoğrafı önizleme"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Açılış tarihine kadar kilitli kalır</span>
            </span>

            <div className="flex items-center gap-3">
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
                Mühürle
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ReadCapsuleModalProps {
  capsule: TimeCapsule | null;
  onClose: () => void;
}

export function ReadCapsuleModal({ capsule, onClose }: ReadCapsuleModalProps) {
  useEffect(() => {
    if (!capsule) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [capsule, onClose]);

  if (!capsule) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="read-capsule-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl p-6 sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-xs font-medium text-[#E2BF6B]">
            <MailOpen className="w-4 h-4" aria-hidden="true" />
            <span>Mühür Açıldı</span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="text-zinc-400 font-mono tabular-nums">
              {formatTurkishDate(capsule.createdAt)} tarihinde yazıldı
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-8">
          <p className="text-xs uppercase tracking-widest text-zinc-400 mb-3">
            {capsule.author} → {capsule.recipient}
          </p>
          <h2
            id="read-capsule-title"
            className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mb-6"
          >
            {capsule.title}
          </h2>

          <div className="rounded-xl bg-[#18161B] border border-zinc-800 p-6 sm:p-8 space-y-6">
            {capsule.imageUrl && (
              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#0A090B] max-h-72">
                <img
                  src={capsule.imageUrl}
                  alt={capsule.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full max-h-72 object-cover"
                />
              </div>
            )}
            <p className="font-serif text-xl sm:text-[1.35rem] leading-relaxed text-zinc-200 whitespace-pre-line">
              {capsule.message}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-4">
          <p className="text-xs text-zinc-400 font-mono tabular-nums">
            Açılış tarihi: {formatTurkishDate(capsule.unlockDate)}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
