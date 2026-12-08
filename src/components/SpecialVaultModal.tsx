import { User } from 'firebase/auth';
import {
  Cloud,
  Eye,
  Lock,
  LogOut,
  MailOpen,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CoupleProfile, CouponItem, TimeCapsule, VisitLog, VisitorNote } from '../types';
import { formatTurkishDate } from '../utils/date';
import { CouponsTab } from './CouponsTab';

interface SpecialVaultModalProps {
  isOpen: boolean;
  profile: CoupleProfile;
  coupons: CouponItem[];
  capsules: TimeCapsule[];
  user: User | null;
  canEdit: boolean;
  isCloudBusy: boolean;
  visits: VisitLog[];
  isLoadingVisits: boolean;
  onRefreshVisits: () => void;
  visitorNotes: VisitorNote[];
  isLoadingVisitorNotes: boolean;
  onRefreshVisitorNotes: () => void;
  onDeleteVisitorNote: (id: string) => void;
  onClose: () => void;
  onLockVault: () => void;
  onOpenSettings: () => void;
  onOpenCapsule: (capsule: TimeCapsule) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onAddCoupon: (coupon: Omit<CouponItem, 'id' | 'createdAt' | 'isUsed'>) => void;
  onToggleCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
}

type VaultTab = 'coupons' | 'letters' | 'admin';

export function SpecialVaultModal({
  isOpen,
  profile,
  coupons,
  capsules,
  user,
  canEdit,
  isCloudBusy,
  visits,
  isLoadingVisits,
  onRefreshVisits,
  visitorNotes,
  isLoadingVisitorNotes,
  onRefreshVisitorNotes,
  onDeleteVisitorNote,
  onClose,
  onLockVault,
  onOpenSettings,
  onOpenCapsule,
  onSignInGoogle,
  onSignOutGoogle,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: SpecialVaultModalProps) {
  const [activeTab, setActiveTab] = useState<VaultTab>('coupons');

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-vault-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#121113]/95 backdrop-blur border-b border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#9F1239]/20 border border-[#E2BF6B]/40 flex items-center justify-center text-[#E2BF6B] shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="special-vault-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB] truncate"
              >
                Özel Bölüm
              </h2>
              <p className="text-xs text-zinc-400">
                {profile.partnerOneName} &amp; {profile.partnerTwoName} · Şifre korumalı özel alan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {profile.pinEnabled && (
              <button
                type="button"
                onClick={onLockVault}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
                <span>Kilitle</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Vault Tabs */}
          <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab('coupons')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'coupons'
                  ? 'bg-[#9F1239] text-white'
                  : 'bg-[#0A090B] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Buluşma Kuponları</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('letters')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'letters'
                  ? 'bg-[#9F1239] text-white'
                  : 'bg-[#0A090B] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
              }`}
            >
              <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Özel Mektuplar ({capsules.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                if (canEdit) {
                  onRefreshVisits();
                  onRefreshVisitorNotes();
                }
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[#9F1239] text-white'
                  : 'bg-[#0A090B] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yönetici &amp; Ziyaretçiler</span>
            </button>
          </div>

          {activeTab === 'coupons' && (
            <CouponsTab
              coupons={coupons}
              profile={profile}
              canEdit={canEdit}
              onAddCoupon={onAddCoupon}
              onToggleCoupon={onToggleCoupon}
              onDeleteCoupon={onDeleteCoupon}
            />
          )}

          {activeTab === 'letters' && (
            <div className="space-y-4">
              {capsules.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-8 text-center">
                  <p className="font-serif text-xl text-[#F5F2EB]">Henüz eklenmiş mektup yok</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {capsules.map((capsule) => (
                    <article
                      key={capsule.id}
                      className="rounded-xl border border-zinc-800 bg-[#141316] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-[#E2BF6B] font-mono tabular-nums mb-1.5">
                          {capsule.author} → {capsule.recipient} · {formatTurkishDate(capsule.createdAt)}
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB] mb-2">
                          {capsule.title}
                        </h3>
                        <p className="text-sm text-zinc-300 line-clamp-3 leading-relaxed">
                          {capsule.message}
                        </p>
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenCapsule(capsule)}
                          className="px-4 py-2 min-h-[38px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                        >
                          Mektubu Oku
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'admin' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
                      Yönetici Hesabı ve Düzenleme Yetkisi
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Bu siteyi paylaşım linki üzerinden herkes salt okunur gezebilir; içerik ekleme ve düzenleme yalnızca Bedir’in Google hesabına açıktır.
                    </p>
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => void onSignOutGoogle()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Çıkış Yap</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isCloudBusy}
                      onClick={() => void onSignInGoogle()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" aria-hidden="true" />
                      <span>{isCloudBusy ? 'Bağlanıyor...' : 'Bedir Yönetici Girişi (Google)'}</span>
                    </button>
                  )}
                </div>

                {user && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800">
                    <p className="text-xs text-zinc-300">
                      Bağlı hesap: <span className="font-mono text-[#F5F2EB]">{user.email}</span> ·{' '}
                      <span className={canEdit ? 'text-[#E2BF6B]' : 'text-zinc-400'}>
                        {canEdit ? 'Tam Düzenleme Yetkili' : 'Salt Okunur Ziyaretçi'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-[#F5F2EB] hover:bg-zinc-800 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
                      <span>Defteri Özelleştir &amp; Şifre Ayarları</span>
                    </button>
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                        Ziyaretçi Kayıtları (Sadece Yönetici Görür)
                      </h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Tarayıcılar gizlilik nedeniyle isim, telefon veya IP adresi vermez; ancak ziyaret saati, cihaz türü, tarayıcı ve saat dilimi özetleri burada listelenir.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isLoadingVisits}
                      onClick={onRefreshVisits}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingVisits ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>Yenile</span>
                    </button>
                  </div>

                  {visits.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-4 text-center">
                      Henüz kaydedilmiş ziyaret özeti yok.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-800/80 max-h-72 overflow-y-auto">
                      {visits.map((v) => (
                        <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="space-y-0.5">
                            <p className="text-[#F5F2EB] font-medium">
                              {v.deviceType} · {v.os} · {v.browser}
                            </p>
                            <p className="text-zinc-400 font-mono text-[11px]">
                              Ekran: {v.screen || '-'} · Dil: {v.language || '-'} · Bölge: {v.timezone || '-'}
                            </p>
                          </div>
                          <span className="text-zinc-400 font-mono tabular-nums text-[11px]">
                            {v.visitedAt ? new Date(v.visitedAt).toLocaleString('tr-TR') : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {canEdit && (
                <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-xl font-semibold text-[#F5F2EB]">
                        Ziyaretçi Öneri Notları ({visitorNotes.length})
                      </h4>
                      <p className="text-xs text-zinc-400 mt-1">
                        Ziyaretçilerin öneri kutusundan bıraktığı notlar yalnızca burada ve sizin hesabınızda görüntülenir.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isLoadingVisitorNotes}
                      onClick={onRefreshVisitorNotes}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isLoadingVisitorNotes ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Yenile</span>
                    </button>
                  </div>

                  {visitorNotes.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-4 text-center">
                      Henüz gelen ziyaretçi öneri notu yok.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-800/80 max-h-72 overflow-y-auto">
                      {visitorNotes.map((note) => (
                        <div key={note.id} className="py-3 space-y-1.5 text-xs">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[#F5F2EB] font-medium">{note.authorName}</span>
                              <span className="px-2 py-0.5 rounded bg-[#9F1239]/20 border border-[#9F1239]/40 text-[10px] text-[#E2BF6B]">
                                {note.category}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-zinc-400 font-mono tabular-nums text-[11px]">
                                {note.createdAt
                                  ? new Date(note.createdAt).toLocaleString('tr-TR')
                                  : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteVisitorNote(note.id)}
                                aria-label="Öneri notunu sil"
                                className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                            {note.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
