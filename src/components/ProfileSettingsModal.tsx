import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Download,
  KeyRound,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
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
  onClose: () => void;
  onSaveProfile: (profile: CoupleProfile) => void;
  onImportDataset: (dataset: JournalDataset) => void;
  onResetSample: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onUpdatePartnerEmail: (email: string) => Promise<void>;
  onRequestEditPermission: (note?: string) => Promise<void>;
  onSetPartnerEditPermission: (canEdit: boolean) => Promise<void>;
  onLockNow: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  dataset,
  user,
  cloudMeta,
  canEdit,
  isCloudBusy,
  cloudStatusMessage,
  onClose,
  onSaveProfile,
  onImportDataset,
  onResetSample,
  onSignInGoogle,
  onSignOutGoogle,
  onUpdatePartnerEmail,
  onRequestEditPermission,
  onSetPartnerEditPermission,
  onLockNow,
}: ProfileSettingsModalProps) {
  const [form, setForm] = useState<CoupleProfile>(dataset.profile);
  const [partnerEmailInput, setPartnerEmailInput] = useState('');
  const [inviteSavedMsg, setInviteSavedMsg] = useState('');
  const [editNoteInput, setEditNoteInput] = useState('');
  const [permissionSavedMsg, setPermissionSavedMsg] = useState('');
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
    setPartnerEmailInput(cloudMeta?.partnerEmail || '');
    setInviteSavedMsg('');
    setEditNoteInput('');
    setPermissionSavedMsg('');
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
  }, [isOpen, dataset.profile, cloudMeta?.partnerEmail]);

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
    if (form.pinEnabled && cleanedPin.length < 4) {
      setPinError('Giriş şifresi aktifken en az 4 rakam girmelisiniz.');
      return;
    }

    onSaveProfile({
      ...form,
      partnerOneName: form.partnerOneName.trim() || 'Birgül',
      partnerTwoName: form.partnerTwoName.trim() || 'Bedir',
      journalTitle: form.journalTitle.trim() || 'Birgül & Bedir',
      coverImageUrl: form.coverImageUrl || undefined,
      pinEnabled: form.pinEnabled,
      pinCode: cleanedPin.length >= 4 ? cleanedPin.slice(0, 8) : '1001',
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

  async function handleSavePartnerEmail() {
    setInviteSavedMsg('');
    await onUpdatePartnerEmail(partnerEmailInput);
    setInviteSavedMsg(
      partnerEmailInput.trim()
        ? 'Ortak erişim kaydedildi. Bu e-posta ile giriş yaptığında tüm defteri görecek.'
        : 'Ortak daveti kaldırıldı.'
    );
  }

  function handleCopyInviteLink() {
    if (!cloudMeta) return;
    const url = `${window.location.origin}/?defter=${encodeURIComponent(cloudMeta.journalId)}`;
    void navigator.clipboard.writeText(url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
  }

  const isOwner = Boolean(user && cloudMeta && cloudMeta.ownerId === user.uid);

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
          {/* Cloud Sync & Partner Surprise Sharing */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
                <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                  Ortak Bulut Senkronizasyonu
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
                  Önce kendi telefonunda Google hesabınla bağlanarak defteri buluta kaydet. Sürpriz günü geldiğinde Birgül’ün Gmail adresini ekleyip iki telefonu anlık eşleyebilirsin.
                </p>
                <button
                  type="button"
                  disabled={isCloudBusy}
                  onClick={() => void onSignInGoogle()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Cloud className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isCloudBusy ? 'Bağlanıyor...' : 'Google ile Giriş Yap ve Buluta Bağla'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-zinc-300">
                  Bağlı hesap: <span className="font-mono text-[#F5F2EB]">{user.email}</span>
                </p>

                {isOwner && cloudMeta && (
                  <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                    <label className="block text-xs font-medium text-zinc-300">
                      Sürpriz İçin Ortak Google E-posta Adresi (Birgül)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        value={partnerEmailInput}
                        onChange={(e) => setPartnerEmailInput(e.target.value)}
                        placeholder="ornek: birgul@gmail.com"
                        className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#141316] border border-zinc-800 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                      />
                      <button
                        type="button"
                        disabled={isCloudBusy}
                        onClick={() => void handleSavePartnerEmail()}
                        className="px-4 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-[#F5F2EB] hover:bg-zinc-800 cursor-pointer shrink-0"
                      >
                        Daveti Kaydet
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCopyInviteLink}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#141316] text-xs text-zinc-300 hover:text-[#F5F2EB] cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
                            <span>Sürpriz Linki Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Sürpriz Davet Linkini Kopyala</span>
                          </>
                        )}
                      </button>
                    </div>

                    {inviteSavedMsg && (
                      <p className="text-xs text-[#E2BF6B]">{inviteSavedMsg}</p>
                    )}

                    {/* Owner Edit Permission Controls */}
                    <div className="pt-3 mt-2 border-t border-zinc-800/80 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
                          <span className="text-xs font-medium text-zinc-200">
                            Düzenleme Yetkisi (Yönetici Kontrolü)
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-zinc-400">
                          {cloudMeta.partnerCanEdit ? 'Ortak Yetkili' : 'Yetki Sende'}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {cloudMeta.partnerCanEdit
                          ? 'Birgül şu an anı ekleyebilir ve düzenleme yapabilir. İstediğin zaman salt okunur moda geri alabilirsin.'
                          : 'Birgül şu an defteri salt okunur görüntüler. Bir şey değiştirmek istediğinde senden yetki ister.'}
                      </p>

                      {cloudMeta.editRequestedAt && (
                        <div className="rounded-lg border border-[#9F1239]/50 bg-[#9F1239]/10 p-3 space-y-2">
                          <p className="text-xs font-medium text-[#F5F2EB]">
                            Bekleyen düzenleme yetkisi isteği var
                          </p>
                          {cloudMeta.editRequestNote && (
                            <p className="text-xs text-zinc-300 italic">
                              “{cloudMeta.editRequestNote}”
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isCloudBusy}
                              onClick={() => {
                                setPermissionSavedMsg('');
                                void onSetPartnerEditPermission(true).then(() =>
                                  setPermissionSavedMsg('Düzenleme yetkisi verildi.')
                                );
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                            >
                              Yetki Ver
                            </button>
                            <button
                              type="button"
                              disabled={isCloudBusy}
                              onClick={() => {
                                setPermissionSavedMsg('');
                                void onSetPartnerEditPermission(false).then(() =>
                                  setPermissionSavedMsg('İstek kapatıldı, yetki sende kaldı.')
                                );
                              }}
                              className="px-3.5 py-1.5 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                            >
                              Reddet
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isCloudBusy}
                          onClick={() => {
                            const nextVal = !cloudMeta.partnerCanEdit;
                            setPermissionSavedMsg('');
                            void onSetPartnerEditPermission(nextVal).then(() =>
                              setPermissionSavedMsg(
                                nextVal
                                  ? 'Birgül için düzenleme yetkisi açıldı.'
                                  : 'Düzenleme yetkisi geri alındı (salt okunur).'
                              )
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-[#F5F2EB] hover:bg-zinc-800 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
                          <span>
                            {cloudMeta.partnerCanEdit
                              ? 'Düzenleme Yetkisini Geri Al'
                              : 'Düzenleme Yetkisi Ver'}
                          </span>
                        </button>
                      </div>

                      {permissionSavedMsg && (
                        <p className="text-xs text-[#E2BF6B]">{permissionSavedMsg}</p>
                      )}
                    </div>
                  </div>
                )}

                {!isOwner && cloudMeta && (
                  <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-zinc-200">
                        Düzenleme Yetkisi Durumu
                      </span>
                      <span className="text-[11px] font-mono text-[#E2BF6B]">
                        {cloudMeta.partnerCanEdit ? 'Yetki Açık' : 'Salt Okunur'}
                      </span>
                    </div>

                    {cloudMeta.partnerCanEdit ? (
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        Yönetici sana düzenleme yetkisi verdi. Yeni anılar, kapsüller ve notlar ekleyebilirsin.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          Defter şu an salt okunur modda. Değişiklik veya ekleme yapmak için yöneticiden yetki isteyebilirsin.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={200}
                            value={editNoteInput}
                            onChange={(e) => setEditNoteInput(e.target.value)}
                            placeholder="İsteğe bağlı kısa not (örn: Yeni fotoğraf ekleyeceğim)"
                            className="flex-1 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#141316] border border-zinc-800 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                          />
                          <button
                            type="button"
                            disabled={isCloudBusy}
                            onClick={() => {
                              setPermissionSavedMsg('');
                              void onRequestEditPermission(editNoteInput).then(() => {
                                setEditNoteInput('');
                                setPermissionSavedMsg('Yetki isteğin yöneticiye iletildi.');
                              });
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer shrink-0"
                          >
                            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {cloudMeta.editRequestedAt ? 'İsteği Yenile' : 'Düzenleme Yetkisi İste'}
                            </span>
                          </button>
                        </div>
                        {cloudMeta.editRequestedAt && !permissionSavedMsg && (
                          <p className="text-xs text-[#E2BF6B]">
                            Yetki isteğin iletildi — yönetici onayı bekleniyor.
                          </p>
                        )}
                        {permissionSavedMsg && (
                          <p className="text-xs text-[#E2BF6B]">{permissionSavedMsg}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {cloudStatusMessage && (
              <p className="text-xs text-zinc-400">{cloudStatusMessage}</p>
            )}
          </div>

          {/* Phone App Install */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                Telefona Kurulum (PWA)
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Uygulamayı ana ekrana kurarak tam ekran ve çevrimdışı önbellekle kullanın.
              </p>
            </div>
            <PWAInstallButton variant="settings" />
          </div>

          {/* PIN Lock Settings */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
                <p className="text-xs font-medium uppercase tracking-wider text-[#E2BF6B]">
                  Gizli Giriş Kilidi (PIN)
                </p>
              </div>
              {form.pinEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLockNow();
                  }}
                  className="text-xs text-zinc-300 underline underline-offset-4 hover:text-[#F5F2EB] cursor-pointer"
                >
                  Şimdi Kilitle
                </button>
              )}
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pinEnabled}
                onChange={(e) => setForm({ ...form, pinEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#9F1239] rounded"
              />
              <span>Uygulama açılışında özel tarih şifresi sor</span>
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
              value={form.coverQuote}
              onChange={(e) => setForm({ ...form, coverQuote: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
            />
          </div>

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
                Profil ve şifre ayarlarını değiştirmek için yönetici yetkisi gerekir.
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
