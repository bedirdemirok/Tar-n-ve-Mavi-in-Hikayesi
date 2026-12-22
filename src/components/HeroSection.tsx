import { Clock, HeartHandshake, Lock, MapPin, SlidersHorizontal } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { HERO_COVER_IMAGE } from '../data/starterData';
import { CoupleProfile, Milestone } from '../types';
import { formatTurkishDate, getMilestoneCountdown } from '../utils/date';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroSectionProps {
  onOpenPrincePrincess?: () => void;
  profile: CoupleProfile;
  memoryCount: number;
  capsulesCount: number;
  weddingCompletedCount: number;
  weddingTotalCount: number;
  milestones: Milestone[];
  canEdit: boolean;
  onOpenCapsuleModal: () => void;
  onOpenSettings: () => void;
  onOpenMapView: () => void;
  onOpenSpecialVault: () => void;
  onOpenWedding: () => void;
  onAddMilestone?: (data: Omit<Milestone, 'id'>) => void;
}

export function HeroSection({
  profile,
  memoryCount,
  capsulesCount,
  weddingCompletedCount,
  weddingTotalCount,
  milestones,
  canEdit,
  onOpenCapsuleModal,
  onOpenSettings,
  onOpenMapView,
  onOpenSpecialVault,
  onOpenWedding,
  onAddMilestone,

  onOpenPrincePrincess,
}: HeroSectionProps) {
const [useFallbackCover, setUseFallbackCover] = useState(false);
const [heroImgFailed, setHeroImgFailed] = useState(false);
const [showQuickMilestone, setShowQuickMilestone] = useState(false);
const [quickTitle, setQuickTitle] = useState('');
const [quickMonthDay, setQuickMonthDay] = useState('');

  useEffect(() => {
    setUseFallbackCover(false);
    setHeroImgFailed(false);
  }, [profile.coverImageUrl]);

  const upcomingMilestone = milestones
    .map((m) => ({
      milestone: m,
      countdown: getMilestoneCountdown(m.date, m.recurringYearly),
    }))
    .filter((item) => item.countdown.daysRemaining >= 0)
    .sort((a, b) => a.countdown.daysRemaining - b.countdown.daysRemaining)[0];

  const coverSrc =
    !useFallbackCover && profile.coverImageUrl ? profile.coverImageUrl : HERO_COVER_IMAGE;

function handleQuickMilestoneSubmit(e: FormEvent) {
e.preventDefault();
if (!onAddMilestone) return;
const cleanedTitle = quickTitle.trim();
const match = quickMonthDay.trim().match(/^(\d{1,2})[./-](\d{1,2})$/);
if (!cleanedTitle || !match) return;
const month = Math.min(12, Math.max(1, Number(match[1])));
const day = Math.min(31, Math.max(1, Number(match[2])));
const year = new Date().getFullYear();
const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
onAddMilestone({
  title: cleanedTitle,
  date: iso,
  note: '',
  recurringYearly: true,
});
setQuickTitle('');
setQuickMonthDay('');
setShowQuickMilestone(false);
}

  function handleCoverError() {
    if (!useFallbackCover && profile.coverImageUrl && profile.coverImageUrl !== HERO_COVER_IMAGE) {
      setUseFallbackCover(true);
      return;
    }
    setHeroImgFailed(true);
  }

  return (
    <section
      id="ana-sayfa"
      className="relative overflow-hidden bg-[#09090B]/70 pt-12 pb-14 sm:pt-16 sm:pb-18 border-b border-zinc-800/80"
    >
      {/* Translucent cover photo backdrop instead of flat black screen */}
      {!heroImgFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
          <img
            src={coverSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={handleCoverError}
            className="w-full h-full object-cover object-[center_28%] opacity-55 sm:opacity-60 scale-[1.01]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/75 via-[#09090B]/40 to-[#09090B]/20" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/35 via-transparent to-[#09090B]/80" />
        </div>
      )}

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs tracking-wider uppercase text-[#E2BF6B] font-medium mb-4">
              {profile.partnerOneName} &amp; {profile.partnerTwoName}
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold leading-[1.06] tracking-tight text-[#F5F2EB] mb-6">
              Tarçın Ve Maviş Hikaye Arşivi
            </h1>

            <p className="text-base sm:text-lg text-zinc-100 leading-relaxed max-w-2xl mb-6">
              {profile.subtitle}
            </p>

            <blockquote className="font-serif italic text-xl text-zinc-100 leading-relaxed max-w-xl py-4 border-y border-zinc-700/80 mb-8">
              “{profile.coverQuote}”
            </blockquote>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-w-full">

<button
                type="button"
                onClick={onOpenMapView}
                className="inline-flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 min-h-[42px] sm:min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316]/90 text-[#E2BF6B] text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors max-w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2BF6B]"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Harita Görünümü</span>
              </button>
            <button
          type="button"
          onClick={onOpenPrincePrincess}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2BF6B]/70 bg-[#18171c] text-[#F5F2EB] hover:border-[#E2BF6B] transition text-sm font-medium"
        >
          Prens ve Prenses
        </button>

              <PWAInstallButton variant="hero" />

              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={onOpenCapsuleModal}
                    className="inline-flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 min-h-[42px] sm:min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316]/90 text-zinc-200 text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors max-w-full cursor-pointer"
                  >
                    <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Mektup Ekle</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 min-h-[42px] sm:min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316]/90 text-zinc-200 text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors max-w-full cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Defteri Özelleştir</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Restored Cover Photo Frame */}
          {!heroImgFailed && (
            <div className="lg:col-span-5">
              <div className="relative mx-auto lg:ml-auto max-w-sm lg:max-w-md aspect-[4/5] rounded-2xl overflow-hidden border border-zinc-700/70 bg-[#141316] shadow-2xl">
                <img
                  src={coverSrc}
                  alt={`${profile.partnerOneName} ve ${profile.partnerTwoName} kapak fotoğrafı`}
                  referrerPolicy="no-referrer"
                  onError={handleCoverError}
                  className="w-full h-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E2BF6B]">
                    Kapak Fotoğrafı
                  </p>
                  <p className="font-serif text-xl text-[#F5F2EB] mt-0.5">
                    {profile.partnerOneName} &amp; {profile.partnerTwoName}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-12 border-t border-zinc-800/90 pt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-0 lg:divide-x lg:divide-zinc-800/90">
          <div className="lg:pr-6">
            <p className="text-xs text-zinc-400 mb-1.5">Defterdeki Anılar</p>
            <p className="font-serif text-2xl font-semibold text-[#F5F2EB] font-mono tabular-nums">
              {memoryCount} Anı
            </p>
            <p className="text-xs text-zinc-400 mt-1">Fotoğraflı &amp; tarihli kayıtlar</p>
          </div>

          <div className="lg:px-6">
            <p className="text-xs text-zinc-400 mb-1.5">Mektuplar &amp; Evlilik</p>
            <p className="font-serif text-2xl font-semibold text-[#F5F2EB] font-mono tabular-nums">
              {capsulesCount} Mektup · {weddingCompletedCount}/{weddingTotalCount}
            </p>
            <p className="text-xs text-zinc-400 mt-1">Tüm mektuplar anında okunabilir</p>
          </div>

          <div className="lg:pl-6">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs text-zinc-400">Sıradaki Özel Gün</p>
              <button
                type="button"
                onClick={() => {
                  if (!onAddMilestone) return;
                  setShowQuickMilestone((prev) => !prev);
                }}
                disabled={!onAddMilestone}
                aria-label="Özel gün ekle"
                title={onAddMilestone ? 'Özel gün ekle' : 'Özel gün eklemek için düzenleme yetkisi gerekli'}
                className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-zinc-700 bg-[#141316] text-xs font-mono text-[#E2BF6B] hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                {showQuickMilestone ? '×' : '+'}
              </button>
            </div>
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
                <p className="text-xs text-zinc-400 mt-1">Sağdaki + ile ay-gün ekleyin</p>
              </>
            )}
            {showQuickMilestone && onAddMilestone && (
              <form onSubmit={handleQuickMilestoneSubmit} className="mt-3 flex flex-wrap gap-1.5">
                <input
                  type="text"
                  required
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Özel gün adı"
                  className="flex-1 min-w-[120px] rounded-md border border-zinc-700 bg-[#141316] px-2.5 py-1.5 text-xs text-[#F5F2EB]"
                />
                <input
                  type="text"
                  required
                  value={quickMonthDay}
                  onChange={(e) => setQuickMonthDay(e.target.value)}
                  placeholder="AA-GG (örn. 08-15)"
                  className="w-28 rounded-md border border-zinc-700 bg-[#141316] px-2.5 py-1.5 text-xs font-mono text-[#F5F2EB]"
                />
                <button
                  type="submit"
                  className="rounded-md bg-[#E2BF6B] px-3 py-1.5 text-xs font-medium text-black hover:bg-[#ebd08a] cursor-pointer"
                >
                  Ekle
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}






