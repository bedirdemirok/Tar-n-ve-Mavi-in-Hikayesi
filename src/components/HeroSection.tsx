import { Clock, MapPin, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HERO_COVER_IMAGE } from '../data/starterData';
import { CoupleProfile, Milestone } from '../types';
import {
  formatTurkishDate,
  getMilestoneCountdown,
  getRelationshipDuration,
} from '../utils/date';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroSectionProps {
  profile: CoupleProfile;
  memoryCount: number;
  lockedCapsulesCount: number;
  readyCapsulesCount: number;
  milestones: Milestone[];
  onOpenCapsuleModal: () => void;
  onOpenSettings: () => void;
  onOpenMapView: () => void;
}

export function HeroSection({
  profile,
  memoryCount,
  lockedCapsulesCount,
  readyCapsulesCount,
  milestones,
  onOpenCapsuleModal,
  onOpenSettings,
  onOpenMapView,
}: HeroSectionProps) {
  const [now, setNow] = useState(() => new Date());
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [profile.coverImageUrl]);

  const duration = getRelationshipDuration(profile.startDate, now);

  const upcomingMilestone = milestones
    .map((m) => ({
      milestone: m,
      countdown: getMilestoneCountdown(m.date, m.recurringYearly),
    }))
    .filter((item) => item.countdown.daysRemaining >= 0)
    .sort((a, b) => a.countdown.daysRemaining - b.countdown.daysRemaining)[0];

  return (
    <section id="ana-sayfa" className="pt-10 pb-12 sm:pt-14 sm:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* Two-column equal-height hero split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs tracking-wider uppercase text-[#E2BF6B] font-medium mb-4">
                {profile.partnerOneName} &amp; {profile.partnerTwoName} ·{' '}
                {formatTurkishDate(profile.startDate)} tarihinden beri
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-[#F5F2EB] mb-6">
                Tarçın Ve Maviş Hikaye Arşivi
              </h1>

              <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl mb-6">
                {profile.subtitle}
              </p>

              <blockquote className="font-serif italic text-xl text-zinc-300 leading-relaxed max-w-lg py-4 border-y border-zinc-800 mb-8">
                “{profile.coverQuote}”
              </blockquote>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenCapsuleModal}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Zaman Kapsülü Mühürle</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316] text-zinc-200 text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Defteri Özelleştir</span>
              </button>

              <button
                type="button"
                onClick={onOpenMapView}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316] text-[#E2BF6B] text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2BF6B]"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Harita Görünümü</span>
              </button>

              <PWAInstallButton variant="hero" />
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="relative flex-1 min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-zinc-800 bg-[#141316]">
              {!heroImgFailed ? (
                <>
                  <img
                    src={profile.coverImageUrl || HERO_COVER_IMAGE}
                    alt={`${profile.partnerOneName} ve ${profile.partnerTwoName} kapak fotoğrafı`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-[center_35%] brightness-95 contrast-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
                  />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#161418] to-[#0D0C0E]">
                  <p className="font-serif text-3xl font-medium text-[#F5F2EB]">
                    {profile.partnerOneName} &amp; {profile.partnerTwoName}
                  </p>
                  <p className="text-sm text-zinc-400 mt-2">Ortak Anı Defteri</p>
                </div>
              )}
            </div>
            <p className="text-xs font-serif italic text-zinc-400 mt-2.5">
              Arşiv Kapağı — {formatTurkishDate(profile.startDate)} başlangıçlı kişisel koleksiyon
            </p>
          </div>
        </div>

        {/* Full-width relationship counter & archive summary strip */}
        <div className="mt-12 border-y border-zinc-800 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-zinc-800">
          <div className="lg:pr-6">
            <p className="text-xs text-zinc-400 mb-1.5">Birlikte Geçen Süre</p>
            <p className="font-serif text-2xl font-semibold text-[#F5F2EB] font-mono tabular-nums">
              {duration.years} Yıl · {duration.months} Ay · {duration.days} Gün
            </p>
            <p className="text-xs text-zinc-400 mt-1 font-mono tabular-nums">
              Toplam {duration.totalDays.toLocaleString('tr-TR')} gün · Saat{' '}
              {String(duration.hours).padStart(2, '0')}
            </p>
          </div>

          <div className="lg:px-6">
            <p className="text-xs text-zinc-400 mb-1.5">Defterdeki Anılar</p>
            <p className="font-serif text-2xl font-semibold text-[#F5F2EB] font-mono tabular-nums">
              {memoryCount} Anı
            </p>
            <p className="text-xs text-zinc-400 mt-1">Fotoğraflı &amp; tarihli kayıtlar</p>
          </div>

          <div className="lg:px-6">
            <p className="text-xs text-zinc-400 mb-1.5">Zaman Kapsülleri</p>
            <p className="font-serif text-2xl font-semibold text-[#F5F2EB] font-mono tabular-nums">
              {lockedCapsulesCount} Kilitli · {readyCapsulesCount} Hazır
            </p>
            <p className="text-xs text-zinc-400 mt-1">Tarihi gelince açılan mektuplar</p>
          </div>

          <div className="lg:pl-6">
            <p className="text-xs text-zinc-400 mb-1.5">Sıradaki Özel Gün</p>
            {upcomingMilestone ? (
              <>
                <p className="font-serif text-2xl font-semibold text-[#F5F2EB] truncate">
                  {upcomingMilestone.milestone.title}
                </p>
                <p className="text-xs text-[#E2BF6B] font-medium mt-1 font-mono tabular-nums">
                  {upcomingMilestone.countdown.label} ·{' '}
                  {formatTurkishDate(upcomingMilestone.countdown.nextDateIso)}
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-2xl font-semibold text-[#F5F2EB]">Henüz Eklenmedi</p>
                <p className="text-xs text-zinc-400 mt-1">Özel günler bölümünden ekleyin</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
