import { CheckCircle2, Plus, RotateCcw, Ticket, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { CoupleProfile, CouponItem } from '../types';
import { formatTurkishDate } from '../utils/date';

interface CouponsTabProps {
  coupons: CouponItem[];
  profile: CoupleProfile;
  canEdit: boolean;
  onAddCoupon: (coupon: Omit<CouponItem, 'id' | 'createdAt' | 'isUsed'>) => void;
  onToggleCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
}

export function CouponsTab({
  coupons,
  profile,
  canEdit,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: CouponsTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [issuer, setIssuer] = useState(profile.partnerTwoName);

  const availableCount = coupons.filter((c) => !c.isUsed).length;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !title.trim()) return;
    onAddCoupon({
      title: title.trim(),
      description: description.trim() || 'İstediğin herhangi bir günde geçerlidir.',
      issuer: issuer.trim() || profile.partnerTwoName,
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
            Buluşma ve Sürpriz Kuponları
          </h3>
          <p className="text-sm text-zinc-400 mt-1 font-mono tabular-nums">
            {availableCount} kullanılabilir kupon · Toplam {coupons.length} kupon
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showForm ? 'Formu Kapat' : 'Yeni Kupon Ekle'}</span>
          </button>
        )}
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kupon Başlığı
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: 1 Adet İstediğin Konser veya Sergi Bileti"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kuponu Veren
              </label>
              <input
                type="text"
                required
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Açıklama / Şartlar
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Örn: Hafta sonu buluşmamızda itirazsız geçerlidir"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] shrink-0 cursor-pointer"
            >
              Kuponu Oluştur
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {coupons.map((coupon) => (
          <article
            key={coupon.id}
            className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${
              coupon.isUsed
                ? 'border-zinc-800/70 bg-[#0F0E11]'
                : 'border-zinc-800 bg-[#141316]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    coupon.isUsed ? 'text-zinc-500' : 'text-[#E2BF6B]'
                  }`}
                >
                  {coupon.isUsed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="font-mono tabular-nums">
                    {coupon.isUsed
                      ? `Kullanıldı${coupon.usedAt ? ` · ${formatTurkishDate(coupon.usedAt)}` : ''}`
                      : 'Kullanılabilir'}
                  </span>
                </span>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteCoupon(coupon.id)}
                    aria-label={`${coupon.title} kuponunu sil`}
                    className="inline-flex items-center justify-center w-9 h-9 -mr-2 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <h4
                className={`font-serif text-2xl font-semibold mb-1.5 ${
                  coupon.isUsed ? 'line-through text-zinc-500' : 'text-[#F5F2EB]'
                }`}
              >
                {coupon.title}
              </h4>
              <p className="text-sm text-zinc-300 leading-relaxed">{coupon.description}</p>
            </div>

            <div className="pt-4 border-t border-dashed border-zinc-700 flex items-center justify-between gap-4">
              <p className="text-xs text-zinc-400">Veren: {coupon.issuer}</p>

              {canEdit ? (
                <button
                  type="button"
                  onClick={() => onToggleCoupon(coupon.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    coupon.isUsed
                      ? 'border border-zinc-700 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800'
                      : 'bg-[#9F1239] text-white hover:bg-[#BE123C]'
                  }`}
                >
                  {coupon.isUsed ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Yeniden Aktif Et</span>
                    </>
                  ) : (
                    <span>Kuponu Kullan</span>
                  )}
                </button>
              ) : (
                <span className="text-xs text-zinc-400 font-mono">
                  {coupon.isUsed ? 'Kullanıldı' : 'Geçerli'}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
