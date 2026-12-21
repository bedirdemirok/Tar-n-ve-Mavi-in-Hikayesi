import { useState } from 'react';
import type { MemberRole } from '../hooks/useRoleGate';
import {
  CoupleProfile,
  DictionaryTerm,
  LoveNote,
  Milestone,
  SongItem,
  VisitedPlace,
} from '../types';
import { LoveJarTab } from './LoveJarTab';
import { MilestonesSection } from './MilestonesSection';
import { SongsDictionaryTab } from './SongsDictionaryTab';
import { VisitedMapTab } from './VisitedMapTab';

export type SpecialTab = 'jar' | 'map' | 'songs' | 'milestones';

interface SpecialSpaceSectionProps {
  sectionRole?: MemberRole | null;
  onRequestRoleGate?: () => void;
  profile: CoupleProfile;
  milestones: Milestone[];
  loveNotes: LoveNote[];
  songs: SongItem[];
  dictionary: DictionaryTerm[];
  visitedPlaces: VisitedPlace[];
  canEdit: boolean;
  onAddMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  onDeleteMilestone: (id: string) => void;
  onAddNote: (note: Omit<LoveNote, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  onAddSong: (song: Omit<SongItem, 'id' | 'createdAt'>) => void;
  onDeleteSong: (id: string) => void;
  onAddTerm: (term: Omit<DictionaryTerm, 'id' | 'createdAt'>) => void;
  onDeleteTerm: (id: string) => void;
  onAddVisitedPlace: (place: Omit<VisitedPlace, 'id' | 'createdAt'>) => void;
  onDeleteVisitedPlace: (id: string) => void;
  activeTab?: SpecialTab;
  onTabChange?: (tab: SpecialTab) => void;
}

const TABS: { id: SpecialTab; label: string }[] = [
  { id: 'jar', label: 'Sevgi Kavanozu' },
  { id: 'map', label: 'Gezi Haritası' },
  { id: 'songs', label: 'Şarkılar & Sözlük' },
  { id: 'milestones', label: 'Özel Günler' },
];

export function SpecialSpaceSection({
  
  sectionRole,
  onRequestRoleGate,profile,
  milestones,
  loveNotes,
  songs,
  dictionary,
  visitedPlaces,
  canEdit,
  onAddMilestone,
  onDeleteMilestone,
  onAddNote,
  onDeleteNote,
  onAddSong,
  onDeleteSong,
  onAddTerm,
  onDeleteTerm,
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
    <section id="bize-ozel" className="py-12 sm:py-16 border-t border-zinc-800 bg-[#0D0C0E]/75">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="mb-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tracking-tight">
            04. {profile.partnerOneName} &amp; {profile.partnerTwoName} Özel Alanı
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-2xl">
            Tarçın için yazılan sevgi kavanozu notları, gidilen şehirler haritası, ortak şarkılarınız, özel sözlüğünüz ve önemli gün geri sayımları bir arada.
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
              {onRequestRoleGate && (
            <button
              type="button"
              onClick={onRequestRoleGate}
              className="inline-flex items-center gap-2 rounded-full border border-[#E2BF6B]/45 bg-[#1b1922] px-3.5 py-1.5 text-xs font-medium text-[#F5F2EB] transition hover:border-[#E2BF6B]"
            >
              <span>{sectionRole ? `Rol: ${sectionRole}` : 'Prens ve Prenses'}</span>
            </button>
          )}

        {activeTab === 'jar' && (
          <LoveJarTab
            notes={loveNotes}
            profile={profile}
            canEdit={canEdit}
            onAddNote={onAddNote}
            onDeleteNote={onDeleteNote}
          />
        )}

        {activeTab === 'map' && (
          <VisitedMapTab
            places={visitedPlaces}
            canEdit={canEdit}
            onAddPlace={onAddVisitedPlace}
            onDeletePlace={onDeleteVisitedPlace}
          />
        )}

        {activeTab === 'songs' && (
          <SongsDictionaryTab
            songs={songs}
            dictionary={dictionary}
            canEdit={canEdit}
            onAddSong={onAddSong}
            onDeleteSong={onDeleteSong}
            onAddTerm={onAddTerm}
            onDeleteTerm={onDeleteTerm}
          />
        )}

        {activeTab === 'milestones' && (
          <MilestonesSection
            milestones={milestones}
            canEdit={canEdit}
            onAddMilestone={onAddMilestone}
            onDeleteMilestone={onDeleteMilestone}
          />
        )}
      </div>
    </section>
  );
}
