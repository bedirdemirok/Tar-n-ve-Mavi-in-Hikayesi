import { useState } from 'react';
import {
  CoupleProfile,
  CouponItem,
  DictionaryTerm,
  LoveNote,
  Milestone,
  QuizQuestion,
  SongItem,
  VisitedPlace,
} from '../types';
import { CouponsTab } from './CouponsTab';
import { LoveJarTab } from './LoveJarTab';
import { MilestonesSection } from './MilestonesSection';
import { QuizTab } from './QuizTab';
import { SongsDictionaryTab } from './SongsDictionaryTab';
import { VisitedMapTab } from './VisitedMapTab';

export type SpecialTab = 'jar' | 'map' | 'coupons' | 'songs' | 'quiz' | 'milestones';

interface SpecialSpaceSectionProps {
  profile: CoupleProfile;
  milestones: Milestone[];
  loveNotes: LoveNote[];
  coupons: CouponItem[];
  songs: SongItem[];
  dictionary: DictionaryTerm[];
  quizQuestions: QuizQuestion[];
  visitedPlaces: VisitedPlace[];
  onAddMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  onDeleteMilestone: (id: string) => void;
  onAddNote: (note: Omit<LoveNote, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  onAddCoupon: (coupon: Omit<CouponItem, 'id' | 'createdAt' | 'isUsed'>) => void;
  onToggleCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
  onAddSong: (song: Omit<SongItem, 'id' | 'createdAt'>) => void;
  onDeleteSong: (id: string) => void;
  onAddTerm: (term: Omit<DictionaryTerm, 'id' | 'createdAt'>) => void;
  onDeleteTerm: (id: string) => void;
  onAddQuestion: (question: Omit<QuizQuestion, 'id'>) => void;
  onDeleteQuestion: (id: string) => void;
  onAddVisitedPlace: (place: Omit<VisitedPlace, 'id' | 'createdAt'>) => void;
  onDeleteVisitedPlace: (id: string) => void;
  activeTab?: SpecialTab;
  onTabChange?: (tab: SpecialTab) => void;
}

const TABS: { id: SpecialTab; label: string }[] = [
  { id: 'jar', label: 'Sevgi Kavanozu' },
  { id: 'map', label: 'Gezi Haritası' },
  { id: 'coupons', label: 'Buluşma Kuponları' },
  { id: 'songs', label: 'Şarkılar & Sözlük' },
  { id: 'quiz', label: 'İlişki Quizi' },
  { id: 'milestones', label: 'Özel Günler' },
];

export function SpecialSpaceSection({
  profile,
  milestones,
  loveNotes,
  coupons,
  songs,
  dictionary,
  quizQuestions,
  visitedPlaces,
  onAddMilestone,
  onDeleteMilestone,
  onAddNote,
  onDeleteNote,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onAddSong,
  onDeleteSong,
  onAddTerm,
  onDeleteTerm,
  onAddQuestion,
  onDeleteQuestion,
  onAddVisitedPlace,
  onDeleteVisitedPlace,
  activeTab: controlledTab,
  onTabChange,
}: SpecialSpaceSectionProps) {
  const [internalTab, setInternalTab] = useState<SpecialTab>('jar');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (next: SpecialTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  return (
    <section id="bize-ozel" className="py-12 sm:py-16 border-t border-zinc-800 bg-[#0D0C0E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="mb-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tracking-tight">
            04. {profile.partnerOneName} &amp; {profile.partnerTwoName} Özel Alanı
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-2xl">
            Günün notunu çekeceğiniz sevgi kavanozu, gidilen şehirler haritası, sürpriz kuponlar, ortak şarkılarınız, özel sözlüğünüz, quiz ve doğum günü geri sayımları bir arada.
          </p>
        </div>

        {/* Segmented Tab Switcher */}
        <div
          role="tablist"
          aria-label="Özel alan sekmeleri"
          className="flex flex-wrap items-center gap-1.5 pb-6 mb-8 border-b border-zinc-800"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#9F1239] text-white'
                    : 'bg-[#141316] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB] hover:border-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'jar' && (
          <LoveJarTab
            notes={loveNotes}
            profile={profile}
            onAddNote={onAddNote}
            onDeleteNote={onDeleteNote}
          />
        )}

        {activeTab === 'map' && (
          <VisitedMapTab
            places={visitedPlaces}
            onAddPlace={onAddVisitedPlace}
            onDeletePlace={onDeleteVisitedPlace}
          />
        )}

        {activeTab === 'coupons' && (
          <CouponsTab
            coupons={coupons}
            profile={profile}
            onAddCoupon={onAddCoupon}
            onToggleCoupon={onToggleCoupon}
            onDeleteCoupon={onDeleteCoupon}
          />
        )}

        {activeTab === 'songs' && (
          <SongsDictionaryTab
            songs={songs}
            dictionary={dictionary}
            onAddSong={onAddSong}
            onDeleteSong={onDeleteSong}
            onAddTerm={onAddTerm}
            onDeleteTerm={onDeleteTerm}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizTab
            questions={quizQuestions}
            onAddQuestion={onAddQuestion}
            onDeleteQuestion={onDeleteQuestion}
          />
        )}

        {activeTab === 'milestones' && (
          <MilestonesSection
            milestones={milestones}
            onAddMilestone={onAddMilestone}
            onDeleteMilestone={onDeleteMilestone}
          />
        )}
      </div>
    </section>
  );
}
