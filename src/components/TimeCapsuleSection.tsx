import { Lock, MailOpen, Plus, Trash2, Unlock } from 'lucide-react';
import { useState } from 'react';
import { CAPSULE_SEAL_IMAGE } from '../data/starterData';
import { TimeCapsule } from '../types';
import { formatTurkishDate, getDaysUntil, isCapsuleUnlocked } from '../utils/date';

interface TimeCapsuleSectionProps {
  capsules: TimeCapsule[];
  onCreateCapsule: () => void;
  onOpenCapsule: (capsule: TimeCapsule) => void;
  onDeleteCapsule: (id: string) => void;
}

export function TimeCapsuleSection({
  capsules,
  onCreateCapsule,
  onOpenCapsule,
  onDeleteCapsule,
}: TimeCapsuleSectionProps) {
  const [sealImgFailed, setSealImgFailed] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedCapsules = [...capsules].sort((a, b) =>
    a.unlockDate.localeCompare(b.unlockDate)
  );

  return (
    <section id="zaman-kapsulu" className="py-12 sm:py-16 border-t border-zinc-800 bg-[#0D0C0E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tracking-tight">
              02. Zaman Kapsülü
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-xl">
              Gelecekteki yıldönümlerinize veya sıradan bir güne mektup mühürleyin. Açılış tarihi gelene kadar içerik gizli kalır.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateCapsule}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Yeni Kapsül Mühürle</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Editorial Wax-Seal Feature */}
          <div className="lg:col-span-4 rounded-2xl border border-zinc-800 bg-[#141316] overflow-hidden">
            <div className="relative aspect-[4/3] w-full bg-[#18161B] border-b border-zinc-800 overflow-hidden">
              {!sealImgFailed ? (
                <>
                  <img
                    src={CAPSULE_SEAL_IMAGE}
                    alt="Bordo balmumu mühürle kapatılmış krem rengi pamuklu zarf"
                    referrerPolicy="no-referrer"
                    onError={() => setSealImgFailed(true)}
                    className="w-full h-full object-cover brightness-90 contrast-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
                  />
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#18161B] text-zinc-400 font-serif text-xl">
                  Mühürlü Zarf
                </div>
              )}
            </div>
            <div className="p-6">
              <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB] mb-2">
                Zamanı Gelince Açılan Sözler
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed mb-4">
                Seçtiğiniz tarih gelene kadar her kapsül mühürlü kalır. Tarih dolduğunda mühür çözülür ve mektup okunabilir hâle gelir.
              </p>
              <p className="text-xs text-[#E2BF6B] font-mono tabular-nums">
                Toplam {capsules.length} kapsül arşivlendi
              </p>
            </div>
          </div>

          {/* Right Capsule List */}
          <div className="lg:col-span-8 space-y-4">
            {sortedCapsules.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-10 text-center">
                <p className="font-serif text-2xl text-[#F5F2EB] mb-2">
                  Henüz mühürlenmiş bir kapsül yok
                </p>
                <p className="text-sm text-zinc-400 mb-6">
                  Gelecekte birlikte okumak istediğiniz ilk mektubu şimdi mühürleyebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={onCreateCapsule}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>İlk Kapsülü Oluştur</span>
                </button>
              </div>
            ) : (
              sortedCapsules.map((capsule) => {
                const unlocked = isCapsuleUnlocked(capsule.unlockDate);
                const daysLeft = getDaysUntil(capsule.unlockDate);

                return (
                  <article
                    key={capsule.id}
                    className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-medium mb-2">
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1.5 text-[#E2BF6B]">
                            {capsule.isOpened ? (
                              <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{capsule.isOpened ? 'Açıldı' : 'Açılmaya Hazır'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="font-mono tabular-nums">
                              Kilitli · {daysLeft} gün kaldı
                            </span>
                          </span>
                        )}
                        <span className="text-zinc-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-zinc-400 font-normal">
                          {capsule.author} → {capsule.recipient}
                        </span>
                      </div>

                      <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
                        {capsule.title}
                      </h3>

                      <p className="text-xs text-zinc-400 font-mono tabular-nums mt-1.5">
                        Mühürlenme: {formatTurkishDate(capsule.createdAt)} · Açılış:{' '}
                        {formatTurkishDate(capsule.unlockDate)}
                      </p>

                      {!unlocked && capsule.hint && (
                        <p className="text-sm text-zinc-300 italic mt-3">
                          İpucu: “{capsule.hint}”
                        </p>
                      )}

                      {unlocked && capsule.isOpened && (
                        <p className="text-sm text-zinc-300 mt-3 line-clamp-2">
                          {capsule.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onOpenCapsule(capsule)}
                          className={`px-4 py-2.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            capsule.isOpened
                              ? 'border border-zinc-700 bg-[#1A181D] text-zinc-200 hover:bg-zinc-800'
                              : 'bg-[#9F1239] text-white hover:bg-[#BE123C]'
                          }`}
                        >
                          {capsule.isOpened ? 'Mektubu Oku' : 'Mührü Aç'}
                        </button>
                      ) : (
                        <span className="px-4 py-2.5 min-h-[40px] inline-flex items-center rounded-lg border border-zinc-800 bg-[#0F0E11] text-xs font-medium text-zinc-500 whitespace-nowrap shrink-0">
                          Tarihi Bekleniyor
                        </span>
                      )}

                      {confirmDeleteId === capsule.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCapsule(capsule.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-3 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                          >
                            Vazgeç
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(capsule.id)}
                          aria-label={`${capsule.title} kapsülünü sil`}
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
