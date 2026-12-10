import { Shuffle, Ticket } from 'lucide-react';
import { useState } from 'react';
import { CouponItem } from '../types';

interface CouponsTabProps {
  coupons: CouponItem[];
}

export function CouponsTab({ coupons }: CouponsTabProps) {
  const [drawnCouponId, setDrawnCouponId] = useState<string | null>(null);
  const drawnCoupon = coupons.find((coupon) => coupon.id === drawnCouponId);

  function drawCoupon() {
    if (coupons.length === 0) return;

    const nextOptions = coupons.filter((coupon) => coupon.id !== drawnCouponId);
    const pool = nextOptions.length > 0 ? nextOptions : coupons;
    const selected = pool[Math.floor(Math.random() * pool.length)];
    setDrawnCouponId(selected.id);
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 sm:p-8 text-center">
      <div aria-live="polite" aria-atomic="true" className="min-h-36 flex flex-col justify-center">
        {drawnCoupon ? (
          <>
            <p className="inline-flex items-center justify-center gap-2 text-xs font-medium text-[#E2BF6B] mb-3">
              <Ticket className="w-4 h-4" aria-hidden="true" />
              Kura sonucu · {drawnCoupon.issuer}
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              {drawnCoupon.title}
            </h3>
            <p className="text-sm text-zinc-300 mt-2">{drawnCoupon.description}</p>
          </>
        ) : (
          <>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              Sürpriz Buluşma Kurası
            </h3>
            <p className="text-sm text-zinc-400 mt-2">
              Butona bas, sizin için rastgele bir sürpriz seçelim.
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={drawCoupon}
        disabled={coupons.length === 0}
        className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] mt-5 rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        <Shuffle className="w-4 h-4" aria-hidden="true" />
        <span>{drawnCoupon ? 'Yeniden Kura Çek' : 'Kura Çek'}</span>
      </button>

      {coupons.length === 0 && (
        <p className="text-sm text-zinc-400 mt-3">Kura havuzunda henüz sürpriz yok.</p>
      )}
    </section>
  );
}
