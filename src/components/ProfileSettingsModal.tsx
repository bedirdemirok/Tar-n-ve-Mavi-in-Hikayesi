import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Download,
  Lock,
  LogOut,
  RotateCcw,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { CAPSULE_SEAL_IMAGE, HERO_COVER_IMAGE } from '../data/starterData';
import { JournalMeta } from '../services/journalSync';
import { CoupleProfile, JournalDataset } from '../types';
import { getLastOfflineCachedCount, warmOfflineAssetCache } from '../utils/offlineCache';
import { compressImageFile } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  dataset: JournalDataset;
  user: User | null;
  cloudMeta: JournalMeta | null;
  canEdit: boolean;
  isCloudBusy: boolean;
  cloudStatusMessage: string;
  shareUrl: string;
  onClose: () => void;
  onSaveProfile: (profile: CoupleProfile) => void;
  onImportDataset: (dataset: JournalDataset) => void;
  onResetSample: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onLockVault: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  dataset,
  user,
  cloudMeta,
  canEdit,
  isCloudBusy,
  cloudStatusMessage,
  shareUrl,
  onClose,
  onSaveProfile,
  onImportDataset,
  onResetSample,
  onSignInGoogle,
  onSignOutGoogle,
  onLockVault,
}: ProfileSettingsModalProps) {
  const [form, setForm] = useState<CoupleProfile>(dataset.profile);
  const [copiedLink, setCopiedLink] = useState(false);
  const [importError, setImportError] = useState('');
  const [coverError, setCoverError] = useState('');
  const [pinError, setPinError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [offlineStatusText, setOfflineStatusText] = useState('');
  const [isCachingOffline, setIsCachingOffline] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(dataset.profile);
    setCopiedLink(false);
    setImportError('');
    setCoverError('');
    setPinError('');
    setConfirmReset(false);
    const prevCached = getLastOfflineCachedCount();
    setOfflineStatusText(
      prevCached > 0
        ? `Cihaz önbelleğinde ${prevCached} fotoğraf çevrimdışı erişime hazır.`
        : ''
    );
  }, [isOpen, dataset.profile]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setPinError('');
    const cleanedPin = form.pinCode.replace(/\D/g, '');
    if (form.pinEnabled && cleanedPin.length < 4 && !form.pinHash) {
      setPinError('Özel Bölüm şifresi aktifken en az 4 rakam girmelisiniz.');
      return;
    }

    onSaveProfile({
      ...form,
      partnerOneName: form.partnerOneName.trim() || 'Birgül',
      partnerTwoName: form.partnerTwoName.trim() || 'Bedir',
      journalTitle: form.journalTitle.trim() || 'Birgül & Bedir',
      coverImageUrl: form.coverImageUrl || undefined,
      pinEnabled: form.pinEnabled,
      pinCode: cleanedPin.length >= 4 ? cleanedPin.slice(0, 8) : form.pinCode || '1001',
      pinHint: form.pinHint.trim(),
    });
    onClose();
  }

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverError('');
    try {
      const compressed = await compressImageFile(file);
      setForm((prev) => ({ ...prev, coverImageUrl: compressed }));
    } catch {
      setCoverError('Kapak fotoğrafı yüklenemedi.');
    }
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bizim-defterimiz-yedek.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handlePrepareOffline() {
    setIsCachingOffline(true);
    try {
      const urls = [
        HERO_COVER_IMAGE,
        CAPSULE_SEAL_IMAGE,
        dataset.profile.coverImageUrl || '',
        ...dataset.memories.map((m) => m.imageUrl || ''),
        ...dataset.capsules.map((c) => c.imageUrl || ''),
      ].filter(Boolean);
      const res = await warmOfflineAssetCache(urls);
      setOfflineStatusText(
        res.totalCount > 0
          ? `${res.cachedCount}/${res.totalCount} görsel ve uygulama kabuğu çevrimdışı için bu cihaza kaydedildi.`
          : 'Uygulama çevrimdışı kullanım için bu cihaza hazırlandı.'
      );
    } finally {
      setIsCachingOffline(false);
    }
  }

  function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as JournalDataset;
        if (!parsed.profile || !Array.isArray(parsed.memories) || !Array.isArray(parsed.capsules)) {
          setImportError('Geçersiz yedek dosyası formatı.');
          return;
        }
        onImportDataset(parsed);
        onClose();
      } catch {
        setImportError('JSON dosyası okunamadı.');
      }
    };
    reader.readAsText(file);
  }

  function handleCopyShareLink() {
    void navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-zinc-800">
          <h2 id="settings-modal-title" className="font-serif text-2xl font-semibold text-[#F5F2EB]">
            Defteri Özelleştir, Şifre ve Bulut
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

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Cloud Sync & Owner Auth */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
                <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                  Yönetici Bulut Senkronizasyonu ve Paylaşım
                </p>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Çıkış Yap</span>
                </button>
              )}
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Paylaşım linki ile herkes siteye şifresiz ve giriş yapmadan salt okunur olarak erişebilir. Düzenleme yapmak için Bedir Google hesabıyla giriş yapmalıdır.
                </p>
                <button
                  type="button"
                  disabled={isCloudBusy}
                  onClick={() => void onSignInGoogle()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Cloud className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isCloudBusy ? 'Bağlanıyor...' : 'Bedir Yönetici Girişi (Google)'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-zinc-300">
                  Bağlı hesap: <span className="font-mono text-[#F5F2EB]">{user.email}</span> ·{' '}
                  <span className={canEdit ? 'text-[#E2BF6B]' : 'text-zinc-400'}>
                    {canEdit ? 'Yönetici (Tam Yetkili)' : 'Salt Okunur Ziyaretçi'}
                  </span>
                </p>

                {cloudMeta && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#141316] text-xs text-zinc-300 hover:text-[#F5F2EB] cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
                          <span>Paylaşım Linki Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Paylaşım Linkini Kopyala</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {cloudStatusMessage && (
              <p className="text-xs text-zinc-400">{cloudStatusMessage}</p>
            )}
          </div>

          {/* Device App Install */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                Masaüstüne veya Telefona Kurulum (PWA)
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Uygulamayı cihazına kurarak tam ekran ve çevrimdışı önbellekle kullanın.
              </p>
            </div>
            <PWAInstallButton variant="settings" />
          </div>

          {/* PIN Lock Settings (Özel Bölüm) */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
                <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                  Özel Bölüm Şifresi (PIN)
                </p>
              </div>
              {form.pinEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLockVault();
                  }}
                  className="text-xs text-zinc-300 underline underline-offset-4 hover:text-[#F5F2EB] cursor-pointer"
                >
                  Özel Bölümü Kilitle
                </button>
              )}
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pinEnabled}
                onChange={(e) => setForm({ ...form, pinEnabled: e.target.checked })}
                disabled={!canEdit}
                className="w-4 h-4 accent-[#9F1239] rounded"
              />
              <span>Özel Bölüm açılışında özel tarih şifresi sor</span>
            </label>

            {form.pinEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    4–8 Haneli Rakam Şifresi
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    disabled={!canEdit}
                    value={form.pinCode}
                    onChange={(e) =>
                      setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })
                    }
                    placeholder="4–8 rakam"
                    className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#141316] border border-zinc-800 text-sm font-mono text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Şifre İpucu
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    disabled={!canEdit}
                    value={form.pinHint}
                    onChange={(e) => setForm({ ...form, pinHint: e.target.value })}
                    placeholder="Örn: Tanışma gün ve ayımız"
                    className="w-full px-3.5 py-2 min-h-[40px] rounded-lg bg-[#141316] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
              </div>
            )}
            {pinError && <p className="text-xs text-rose-400">{pinError}</p>}
          </div>

          {/* Names & Cover Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                İlk İsim
              </label>
              <input
                type="text"
                required
                disabled={!canEdit}
                value={form.partnerOneName}
                onChange={(e) => setForm({ ...form, partnerOneName: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                İkinci İsim
              </label>
              <input
                type="text"
                required
                disabled={!canEdit}
                value={form.partnerTwoName}
                onChange={(e) => setForm({ ...form, partnerTwoName: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Defter Başlığı
              </label>
              <input
                type="text"
                required
                disabled={!canEdit}
                value={form.journalTitle}
                onChange={(e) => setForm({ ...form, journalTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Başlangıç / Tanışma Tarihi
              </label>
              <input
                type="date"
                required
                disabled={!canEdit}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Kapak Açıklaması
            </label>
            <textarea
              rows={2}
              disabled={!canEdit}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Kapak Sözü / Alıntı
            </label>
            <textarea
              rows={2}
              disabled={!canEdit}
              value={form.coverQuote}
              onChange={(e) => setForm({ ...form, coverQuote: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
            />
          </div>

          {canEdit && (
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kapak Fotoğrafı (İsteğe Bağlı)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cihazdan Fotoğraf Seç</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>

                {form.coverImageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, coverImageUrl: undefined }))}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                  >
                    Varsayılan Kapağa Dön
                  </button>
                )}
              </div>
              {coverError && <p className="text-xs text-rose-400 mt-1.5">{coverError}</p>}
              {form.coverImageUrl && (
                <div className="mt-3 rounded-xl overflow-hidden border border-zinc-800 bg-[#0A090B] h-32">
                  <img
                    src={form.coverImageUrl}
                    alt="Kapak önizleme"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-zinc-800 space-y-3">
            <p className="text-xs font-medium text-zinc-300">Çevrimdışı Erişim ve Veri Yedekleme</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isCachingOffline}
                onClick={() => void handlePrepareOffline()}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E2BF6B]/40 bg-[#1A181D] text-xs font-medium text-[#E2BF6B] hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isCachingOffline ? 'Önbelleğe Alınıyor...' : 'Çevrimdışı için Hazırla'}</span>
              </button>

              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yedeği İndir (JSON)</span>
              </button>

              {canEdit && (
                <>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Yedek Yükle</span>
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImport}
                      className="hidden"
                    />
                  </label>

                  {confirmReset ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetSample();
                          onClose();
                        }}
                        className="px-3.5 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                      >
                        Örneklere Dön
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 cursor-pointer"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Örnek Veriye Sıfırla</span>
                    </button>
                  )}
                </>
              )}
            </div>
            {offlineStatusText && (
              <p className="text-xs text-[#E2BF6B]">{offlineStatusText}</p>
            )}
            {importError && <p className="text-xs text-rose-400">{importError}</p>}
          </div>

          <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            {!canEdit ? (
              <p className="text-xs text-zinc-400">
                Düzenleme yapmak için Bedir yönetici hesabıyla giriş yapılmalıdır.
              </p>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[42px] rounded-lg border border-zinc-700 bg-[#1A181D] text-sm font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                Kapat
              </button>
              {canEdit && (
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
                >
                  Kaydet
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
