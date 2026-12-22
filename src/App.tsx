import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';

import { X } from 'lucide-react';

import { useCallback, useEffect, useRef, useState } from 'react';

import { BucketListSection } from './components/BucketListSection';

import { CreateCapsuleModal, ReadCapsuleModal } from './components/CapsuleModal';

import { Header } from './components/Header';

import { HeroSection } from './components/HeroSection';

import { MemoryFormModal } from './components/MemoryFormModal';

import { MemoryModal } from './components/MemoryModal';

import { MemorySection, MemoryViewMode } from './components/MemorySection';

import { PrincePrincessMemoryModal, NewPrincePrincessMemoryInput, UpdatePrincePrincessMemoryInput } from './components/PrincePrincessMemoryModal';

import { OfflineIndicator } from './components/OfflineIndicator';

import { PinLockScreen } from './components/PinLockScreen';

import { ProfileSettingsModal } from './components/ProfileSettingsModal';

import { SpecialSpaceSection, SpecialTab } from './components/SpecialSpaceSection';
import { VisitedMapTab } from './components/VisitedMapTab';
import { RolePasscodeModal } from './components/RolePasscodeModal';
import { useRoleGate, type MemberRole } from './hooks/useRoleGate';

import { SpecialVaultModal } from './components/SpecialVaultModal';

import { TimeCapsuleSection } from './components/TimeCapsuleSection';

import { VisitorNotesSection } from './components/VisitorNotesSection';

import { WeddingChecklistModal } from './components/WeddingChecklistModal';

import {

  CAPSULE_SEAL_IMAGE,

  HERO_COVER_IMAGE,

  removeIzmirAndIstanbulRecords,

  STARTER_DATASET,

} from './data/starterData';

import { auth, googleProvider } from './firebase';

import { createBucketDoc, createCapsuleDoc, createDictionaryTermDoc, createLoveNoteDoc, createMemoryDoc, createMilestoneDoc, createSongDoc, createVisitedPlaceDoc, createVisitorNoteDoc, createWeddingTaskDoc, deleteSubDoc, deleteVisitorNoteDoc, ensureMemoryDoc, fetchOwnerPrivatePin, fetchOwnerVisitorNotes, fetchOwnerVisits, findOrCreateJournalForOwner, findPublishedJournal, importDatasetToCloud, backfillStarterMemoriesToPublic, isOwnerUser, JournalMeta, openCapsuleDoc, recordVisitDoc, resetCompletedBucketItems, subscribeToPublicJournal, toggleBucketDoc, toggleMemoryFavoriteDoc, toggleWeddingTaskDoc, updateJournalProfileDoc, updateMemoryDoc, updateWeddingTaskDoc } from './services/journalSync';

import {

  BucketItem,

  CoupleProfile,

  DictionaryTerm,

  JournalDataset,

  LoveNote,

  MemoryEntry,

  Milestone,

  SongItem,

  TimeCapsule,

  VisitedPlace,

  VisitLog,

  VisitorNote,

  VisitorNoteCategory,

  WeddingTask,

} from './types';

import { getTodayIsoLocal } from './utils/date';

import { warmOfflineAssetCache } from './utils/offlineCache';

import { loadJournalData, resetJournalData, saveJournalData } from './utils/storage';



const SPECIAL_UNLOCK_KEY = 'bizim_defterimiz_special_unlocked_v1';

const INVITE_SESSION_KEY = 'bizim_defterimiz_invite_id';

const LOCAL_VISITOR_NOTES_KEY = 'bizim_defterimiz_local_visitor_notes_v1';

const BUCKET_LIST_STATUS_MIGRATION_KEY = 'bizim_defterimiz_bucket_list_status_migration_v1';

export default function App() {



const handleAddPrincePrincessMemory = async (input: NewPrincePrincessMemoryInput) => {
  const [year, month] = input.monthYear.split('-');
  const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const formattedDate = year && month ? `${monthNames[Number(month) - 1] || month} ${year}` : input.monthYear;
  const nowIso = new Date().toISOString();
  const targetJournalId = cloudMeta?.journalId || 'bizim-defter';
  const images = input.imageDataUrl ? [input.imageDataUrl] : [];
  const sample = dataset.memories[0];
  const newMemory = {
    ...(sample || {}),
    id: `pp-${Date.now()}`,
    title: input.title?.trim() || input.badge || input.location?.trim() || 'Yeni Anı',
    date: formattedDate,
    location: input.location,
    category: (input.category?.trim() || sample?.category || 'Özel') as MemoryEntry['category'],
    story: input.note || input.location,
    imageUrl: images[0] || '',
    imageUrls: images,
    likes: 0,
    isFavorite: false,
    createdAt: nowIso,
  };
  const result = await createMemoryDoc(targetJournalId, user?.uid ?? 'guest-role', newMemory);
  if (result && result.success === false) {
    console.error('CREATE_MEMORY_ERR:', result.error);
    return;
  }
  setDataset((prev) => ({ ...prev, memories: [newMemory, ...prev.memories] }));
  window.location.hash = '#ani-defteri';
};

  const handleDeletePrincePrincessMemory = (id: string) => {
    setDataset((prev) => ({ ...prev, memories: prev.memories.filter((mem) => mem.id !== id) }));
    setSelectedMemory((prev) => (prev && prev.id === id ? null : prev));
    if (cloudMeta) { void deleteSubDoc(cloudMeta.journalId, 'memories', id); }
  };

const handleUpdatePrincePrincessMemory = (input: UpdatePrincePrincessMemoryInput) => {
setDataset((prev) => {
  const nextMemories = prev.memories.map((mem) => mem.id !== input.id ? mem : { ...mem, title: input.title, date: input.date, location: input.location, category: input.category as typeof mem.category, story: input.story, imageUrl: input.imageDataUrl ?? mem.imageUrl, imageUrls: input.imageDataUrl ? [input.imageDataUrl] : mem.imageUrls });
  const updated = nextMemories.find((mem) => mem.id === input.id);
  if (updated && user && cloudMeta) { const { id: _id, createdAt: _ca, ...rest } = updated; void updateMemoryDoc(cloudMeta.journalId, input.id, rest); }
  return { ...prev, memories: nextMemories };
});
};


  const [isPrincePrincessModalOpen, setIsPrincePrincessModalOpen] = useState(false);

  const [dataset, setDataset] = useState<JournalDataset>(() =>

    removeIzmirAndIstanbulRecords(loadJournalData())

  );

  const latestDatasetRef = useRef<JournalDataset>(dataset);

  latestDatasetRef.current = dataset;



  useEffect(() => {

    const valentineMemory = STARTER_DATASET.memories.find(

      (memory) => memory.id === 'mem-kardesler-tepesi-cicek'

    );

    if (!valentineMemory) return;



    setDataset((previous) => {

      const existing = previous.memories.find(

        (memory) => memory.id === valentineMemory.id

      );

      if (existing) {

        const needsUpdate =

          existing.title !== valentineMemory.title ||

          existing.date !== valentineMemory.date ||

          existing.location !== valentineMemory.location ||

          existing.story !== valentineMemory.story ||

          existing.imageUrl !== valentineMemory.imageUrl;

        if (!needsUpdate) return previous;

        return {

          ...previous,

          memories: previous.memories.map((memory) =>

            memory.id === valentineMemory.id ? valentineMemory : memory

          ),

        };

      }

      return {

        ...previous,

        memories: [valentineMemory, ...previous.memories],

      };

    });

  }, [dataset.memories]);



  const [isSpecialUnlocked, setIsSpecialUnlocked] = useState<boolean>(() => {

    try {

      return sessionStorage.getItem(SPECIAL_UNLOCK_KEY) === '1';

    } catch {

      return false;

    }

  });

  const [isSpecialPinPromptOpen, setIsSpecialPinPromptOpen] = useState(false);

  const [isSpecialVaultOpen, setIsSpecialVaultOpen] = useState(false);

  const [isWeddingModalOpen, setIsWeddingModalOpen] = useState(false);



  const [user, setUser] = useState<User | null>(null);

  const [cloudMeta, setCloudMeta] = useState<JournalMeta | null>(null);
useEffect(() => {
if (!cloudMeta) return;
const flag = `bizim_defter_starter_backfilled_v1_{cloudMeta.journalId}`;
if (localStorage.getItem(flag)) return;
void backfillStarterMemoriesToPublic(
  cloudMeta.journalId,
  user?.uid ?? 'guest-role',
  STARTER_DATASET.memories
).then(() => localStorage.setItem(flag, '1'));
}, [cloudMeta, user?.uid]);

  const [isCloudBusy, setIsCloudBusy] = useState(false);

  const [cloudStatusMessage, setCloudStatusMessage] = useState('');

  const [permissionNotice, setPermissionNotice] = useState('');

  const ownerPinRef = useRef<{ pinCode?: string } | null>(null);



  const [visits, setVisits] = useState<VisitLog[]>([]);

  const [isLoadingVisits, setIsLoadingVisits] = useState(false);

  const [visitorNotes, setVisitorNotes] = useState<VisitorNote[]>([]);

  const [isLoadingVisitorNotes, setIsLoadingVisitorNotes] = useState(false);



  const [selectedMemory, setSelectedMemory] = useState<MemoryEntry | null>(null);

  const [isMemoryFormOpen, setIsMemoryFormOpen] = useState(false);

  const [editingMemory, setEditingMemory] = useState<MemoryEntry | null>(null);



  const [isCreateCapsuleOpen, setIsCreateCapsuleOpen] = useState(false);

  const [readingCapsule, setReadingCapsule] = useState<TimeCapsule | null>(null);



  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [memoryViewMode, setMemoryViewMode] = useState<MemoryViewMode>('gallery');

  const [activePage, setActivePage] = useState<string>(() => window.location.hash || '#ana-sayfa');



  useEffect(() => {

    const onHashChange = () => {

      const next = window.location.hash || '#ana-sayfa';

      setActivePage(next);

      window.scrollTo({ top: 0, behavior: 'smooth' });

    };

    window.addEventListener('hashchange', onHashChange);

    return () => window.removeEventListener('hashchange', onHashChange);

  }, []);



  const [specialTab, setSpecialTab] = useState<SpecialTab>('jar');
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const sectionRoleGate = useRoleGate();
  const [sectionRoles, setSectionRoles] = useState<{ letters: MemberRole | null; bucket: MemberRole | null; special: MemberRole | null }>({ letters: null, bucket: null, special: null });
  const [pendingGateTarget, setPendingGateTarget] = useState<'letters' | 'bucket' | 'special' | null>(null);
const requireBucketGate = true;
  const requireSectionRole = (
target: 'letters' | 'bucket' | 'special',
action: () => void,
) => {
if (sectionRoles[target]) {
  action();
  return;
}
setPendingGateTarget(target);
sectionRoleGate.openGate();
};


  const [isOnline, setIsOnline] = useState(() =>

    typeof navigator !== 'undefined' ? navigator.onLine : true

  );

  const [onlineRetryTick, setOnlineRetryTick] = useState(0);

  const [isMapsQuotaExceeded, setIsMapsQuotaExceeded] = useState(false);



  useEffect(() => {

    const onQuotaExceeded = () => setIsMapsQuotaExceeded(true);

    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);

    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);

  }, []);



  // Strict single-owner editing: only Bedir (demirokbedir@gmail.com) can edit

  const canEdit = Boolean(

    user && isOwnerUser(user) && (!cloudMeta || cloudMeta.ownerId === user.uid)

  );



  useEffect(() => {

    const onOnline = () => {

      setIsOnline(true);

      setOnlineRetryTick((t) => t + 1);

    };

    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);

    window.addEventListener('offline', onOffline);

    return () => {

      window.removeEventListener('online', onOnline);

      window.removeEventListener('offline', onOffline);

    };

  }, []);



  useEffect(() => {

    if (!isOnline) return;

    const urls = [

      HERO_COVER_IMAGE,

      CAPSULE_SEAL_IMAGE,

      dataset.profile.coverImageUrl || '',

      ...dataset.memories.map((m) => m.imageUrl || ''),

      ...dataset.capsules.map((c) => c.imageUrl || ''),

    ].filter(Boolean);

    void warmOfflineAssetCache(urls);

  }, [isOnline, dataset.memories, dataset.capsules, dataset.profile.coverImageUrl]);



  useEffect(() => {

    if (!permissionNotice) return;

    const timer = window.setTimeout(() => setPermissionNotice(''), 6000);

    return () => window.clearTimeout(timer);

  }, [permissionNotice]);



  // Capture shared ?defter=<journalId> on initial load

  useEffect(() => {

    try {

      const params = new URLSearchParams(window.location.search);

      const defterId = params.get('defter');

      if (defterId) {

        sessionStorage.setItem(INVITE_SESSION_KEY, defterId);

      }

    } catch {

      // Ignore URL/sessionStorage issues

    }

  }, []);



  // Persist local cache for offline PWA viewing

  useEffect(() => {

    saveJournalData(dataset);

  }, [dataset]);



  const loadVisitsForOwner = useCallback(async (journalId: string) => {

    setIsLoadingVisits(true);

    try {

      const list = await fetchOwnerVisits(journalId);

      setVisits(list);

    } finally {

      setIsLoadingVisits(false);

    }

  }, []);



  const loadVisitorNotesForOwner = useCallback(async (journalId: string) => {

    setIsLoadingVisitorNotes(true);

    try {

      const cloudNotes = await fetchOwnerVisitorNotes(journalId);

      let localNotes: VisitorNote[] = [];

      try {

        const raw = localStorage.getItem(LOCAL_VISITOR_NOTES_KEY);

        if (raw) {

          const parsed = JSON.parse(raw) as unknown;

          if (Array.isArray(parsed)) localNotes = parsed as VisitorNote[];

        }

      } catch {

        // Ignore localStorage issues

      }

      const seen = new Set(cloudNotes.map((n) => n.id));

      const merged = [...cloudNotes, ...localNotes.filter((n) => !seen.has(n.id))];

      setVisitorNotes(merged);

    } finally {

      setIsLoadingVisitorNotes(false);

    }

  }, []);



  // Auth & live Firestore public + owner sync

  useEffect(() => {

    let unsubJournal: (() => void) | null = null;

    let cancelled = false;



    const getPreferredJournalId = (): string | null => {

      try {

        return sessionStorage.getItem(INVITE_SESSION_KEY);

      } catch {

        return null;

      }

    };



    const connectPublicView = async (isVisitorTelemetryEligible: boolean) => {

      const pubMeta = await findPublishedJournal(getPreferredJournalId());

      if (cancelled || !pubMeta) return;

      setCloudMeta(pubMeta);

      setCloudStatusMessage(

        navigator.onLine

          ? 'PaylaÃ…Å¸Ã„Â±lan arÃ…Å¸iv canlÃ„Â± senkronizasyonla salt okunur gÃƒÂ¶rÃƒÂ¼ntÃƒÂ¼leniyor.'

          : 'Ãƒâ€¡evrimdÃ„Â±Ã…Å¸Ã„Â± mod Ã¢â‚¬â€ cihazdaki ÃƒÂ¶nbellekten gÃƒÂ¶rÃƒÂ¼ntÃƒÂ¼leniyor.'

      );

      if (isVisitorTelemetryEligible) {

        void recordVisitDoc(pubMeta.journalId);

      }

      unsubJournal = subscribeToPublicJournal(

        pubMeta.journalId,

        null,

        (nextMeta) => setCloudMeta(nextMeta),

        (patch) =>

          setDataset((prev) =>

            removeIzmirAndIstanbulRecords({ ...prev, ...patch })

          )

      );

    };



    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {

      if (unsubJournal) {

        unsubJournal();

        unsubJournal = null;

      }



      setUser(nextUser);

      ownerPinRef.current = null;



      if (!nextUser) {

        setVisits([]);

        setVisitorNotes([]);

        setIsCloudBusy(false);

        void connectPublicView(true);

        return;

      }



      if (!isOwnerUser(nextUser)) {

        setVisits([]);

        setVisitorNotes([]);

        setIsCloudBusy(false);

        setPermissionNotice('Bu hesap salt okunur ziyaretÃƒÂ§i modundadÃ„Â±r; dÃƒÂ¼zenleme yalnÃ„Â±zca BedirÃ¢â‚¬â„¢e aittir.');

        void connectPublicView(true);

        return;

      }



      // Owner Bedir signed in

      setIsCloudBusy(true);

      setCloudStatusMessage('YÃƒÂ¶netici bulut arÃ…Å¸ivi eÃ…Å¸leniyor...');



      void findOrCreateJournalForOwner(nextUser, latestDatasetRef.current)

        .then(async (meta) => {

          if (cancelled) return;

          const migrationKey = `${BUCKET_LIST_STATUS_MIGRATION_KEY}_${meta.journalId}`;

          if (localStorage.getItem(migrationKey) !== '1') {

            await resetCompletedBucketItems(meta.journalId);

            localStorage.setItem(migrationKey, '1');

          }

          if (cancelled) return;

          const privatePin = await fetchOwnerPrivatePin(meta.journalId);

          if (cancelled) return;

          ownerPinRef.current = privatePin ? { pinCode: privatePin } : null;



          if (navigator.onLine) {

            await Promise.all(

              [

                'mem-gurun-yolculuk',

                'mem-gurun-abi-kabir-ziyareti',

                'mem-gurun-birlikte',

                'mem-gurun-doga-molasi',

                'mem-gurun-sevgiyle',

                'mem-gurun-el-ele',

              ].map((id) => deleteSubDoc(meta.journalId, 'memories', id))

            );

            const gurunMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-gurun-gezisi'

            );

            if (gurunMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, gurunMemory);

            }

            const valentineMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-kardesler-tepesi-cicek'

            );

            if (valentineMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, valentineMemory);

              await updateMemoryDoc(meta.journalId, valentineMemory.id, valentineMemory);

            }

            const c180Memory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-c180-sivas'

            );

            if (c180Memory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, c180Memory);

              await updateMemoryDoc(meta.journalId, c180Memory.id, c180Memory);

            }

            const darendeMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-darende-malatyaseferi-2026'

            );

            if (darendeMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, darendeMemory);

              await updateMemoryDoc(meta.journalId, darendeMemory.id, darendeMemory);

            }

            const birthdayMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-bedirin-dogum-gunu-dag-evi-2026'

            );

            if (birthdayMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, birthdayMemory);

              await updateMemoryDoc(meta.journalId, birthdayMemory.id, birthdayMemory);

            }

            const bostonMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-boston-kafe-sivas-acilis-2026'

            );

            if (bostonMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, bostonMemory);

              await updateMemoryDoc(meta.journalId, bostonMemory.id, bostonMemory);

            }

            const mabeynMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-pasabahce-mabeyn-sivas-2026'

            );

            if (mabeynMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, mabeynMemory);

              await updateMemoryDoc(meta.journalId, mabeynMemory.id, mabeynMemory);

            }

            const psychologistMemory = STARTER_DATASET.memories.find(

              (memory) => memory.id === 'mem-pamuk-tarcin-uzman-psikolog-2026'

            );

            if (psychologistMemory) {

              await ensureMemoryDoc(meta.journalId, nextUser.uid, psychologistMemory);

              await updateMemoryDoc(meta.journalId, psychologistMemory.id, psychologistMemory);

            }

            await Promise.all(

              STARTER_DATASET.visitedPlaces

                .filter((place) =>

                  place.id === 'plc-gurun-gezisi' ||

                  place.id === 'plc-sivas-numan-efendi' ||

                  place.id === 'plc-sivas-ugurlama' ||

                  place.id === 'plc-darende-malatyaseferi' ||

                  place.id === 'plc-boston-kafe-cumhuriyet' ||

                  place.id === 'plc-pasabahce-mabeyn-sivas'

                )

                .map((place) => createVisitedPlaceDoc(meta.journalId, nextUser.uid, place))

            );

          }

          if (cancelled) return;



          setCloudMeta(meta);

          setCloudStatusMessage(

            navigator.onLine

              ? 'YÃƒÂ¶netici bulut senkronizasyonu aktif.'

              : 'Ãƒâ€¡evrimdÃ„Â±Ã…Å¸Ã„Â± mod Ã¢â‚¬â€ cihazdaki ÃƒÂ¶nbellekten gÃƒÂ¶rÃƒÂ¼ntÃƒÂ¼leniyor.'

          );

          setIsCloudBusy(false);



          unsubJournal = subscribeToPublicJournal(

            meta.journalId,

            ownerPinRef.current,

            (nextMeta) => setCloudMeta(nextMeta),

            (patch) =>

              setDataset((prev) =>

                removeIzmirAndIstanbulRecords({ ...prev, ...patch })

              )

          );



          void loadVisitsForOwner(meta.journalId);

          void loadVisitorNotesForOwner(meta.journalId);

        })

        .catch((err: unknown) => {

          if (cancelled) return;

          setIsCloudBusy(false);

          setCloudStatusMessage(

            !navigator.onLine

              ? 'Ãƒâ€¡evrimdÃ„Â±Ã…Å¸Ã„Â± mod Ã¢â‚¬â€ cihazdaki ÃƒÂ¶nbellekten gÃƒÂ¶rÃƒÂ¼ntÃƒÂ¼leniyor.'

              : err instanceof Error

              ? err.message

              : 'Bulut senkronizasyonu baÃ…Å¸latÃ„Â±lamadÃ„Â±.'

          );

        });

    });



    return () => {

      cancelled = true;

      unsubAuth();

      if (unsubJournal) unsubJournal();

    };

  }, [onlineRetryTick, loadVisitsForOwner, loadVisitorNotesForOwner]);



  const handleUnlockSpecial = useCallback(() => {

    setIsSpecialUnlocked(true);

    setIsSpecialPinPromptOpen(false);

    setIsSpecialVaultOpen(true);

    try {

      sessionStorage.setItem(SPECIAL_UNLOCK_KEY, '1');

    } catch {

      // Ignore sessionStorage restrictions

    }

    if (canEdit && cloudMeta) {

      void loadVisitsForOwner(cloudMeta.journalId);

      void loadVisitorNotesForOwner(cloudMeta.journalId);

    }

  }, [canEdit, cloudMeta, loadVisitsForOwner, loadVisitorNotesForOwner]);



  const handleLockSpecial = useCallback(() => {

    setIsSpecialUnlocked(false);

    setIsSpecialVaultOpen(false);

    try {

      sessionStorage.removeItem(SPECIAL_UNLOCK_KEY);

    } catch {

      // Ignore

    }

  }, []);



  const handleOpenSpecialVault = useCallback(() => {

    if (dataset.profile.pinEnabled && !isSpecialUnlocked) {

      setIsSpecialPinPromptOpen(true);

      return;

    }

    setIsSpecialVaultOpen(true);

    if (canEdit && cloudMeta) {

      void loadVisitsForOwner(cloudMeta.journalId);

      void loadVisitorNotesForOwner(cloudMeta.journalId);

    }

  }, [

    dataset.profile.pinEnabled,

    isSpecialUnlocked,

    canEdit,

    cloudMeta,

    loadVisitsForOwner,

    loadVisitorNotesForOwner,

  ]);



  async function handleSignInGoogle() {

    setIsCloudBusy(true);

    setCloudStatusMessage('');

    try {

      await signInWithPopup(auth, googleProvider);

    } catch (err: unknown) {

      setIsCloudBusy(false);

      setCloudStatusMessage(

        err instanceof Error

          ? 'Google giriÃ…Å¸i tamamlanamadÃ„Â± veya pencere kapatÃ„Â±ldÃ„Â±.'

          : 'GiriÃ…Å¸ yapÃ„Â±lamadÃ„Â±.'

      );

    }

  }



  async function handleSignOutGoogle() {

    setIsCloudBusy(true);

    try {

      await signOut(auth);

      setVisits([]);

      setVisitorNotes([]);

      setCloudStatusMessage('Oturum kapatÃ„Â±ldÃ„Â±; salt okunur gÃƒÂ¶rÃƒÂ¼nÃƒÂ¼me geÃƒÂ§ildi.');

    } finally {

      setIsCloudBusy(false);

    }

  }



  function ensureCanEdit(): boolean {

    if (canEdit) return true;

    setPermissionNotice(

      'Bu arÃ…Å¸iv ziyaretÃƒÂ§iler iÃƒÂ§in salt okunurdur. DÃƒÂ¼zenleme yetkisi yalnÃ„Â±zca BedirÃ¢â‚¬â„¢e aittir.'

    );

    return false;

  }



  function handleSaveMemory(

    data: Omit<MemoryEntry, 'id' | 'createdAt'>,

    existingId?: string

  ) {

    if (!ensureCanEdit()) return;

    if (existingId) {

      setDataset((prev) => ({

        ...prev,

        memories: prev.memories.map((m) =>

          m.id === existingId ? { ...m, ...data } : m

        ),

      }));

      if (selectedMemory?.id === existingId) {

        setSelectedMemory((prev) => (prev ? { ...prev, ...data } : null));

      }

      if (cloudMeta) {

        void updateMemoryDoc(cloudMeta.journalId, existingId, data);

      }

      return;

    }



    const newMemory: MemoryEntry = {

      ...data,

      id: `mem-${Date.now()}`,

      createdAt: new Date().toISOString(),

    };

    setDataset((prev) => ({

      ...prev,

      memories: [newMemory, ...prev.memories],

    }));

    const targetJournalId = cloudMeta?.journalId || "bizim-defter"; console.log("HEDEF JOURNAL:", targetJournalId, "META:", cloudMeta); createMemoryDoc(targetJournalId, user?.uid ?? "guest-role", newMemory).catch((e) => console.error("CREATE_MEMORY_ERR:", e));

  }



  function handleLikeMemory(id: string, nextLikes: number) {

    setDataset((prev) => ({ ...prev, memories: prev.memories.map((m) => (m.id === id ? { ...m, likes: nextLikes } : m)) }));

    setSelectedMemory((prev) => (prev && prev.id === id ? { ...prev, likes: nextLikes } : prev));

    if (canEdit && cloudMeta) { const cur = dataset.memories.find((m) => m.id === id); if (cur) { const { id: _i, createdAt: _c, ...rest } = cur; void updateMemoryDoc(cloudMeta.journalId, id, { ...rest, likes: nextLikes }); } }

  }



  function handleDeleteMemory(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      memories: prev.memories.filter((m) => m.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'memories', id);

    }

  }



  function handleToggleFavorite(id: string) {

    if (!ensureCanEdit()) return;

    const target = dataset.memories.find((m) => m.id === id);

    const nextVal = target ? !target.isFavorite : true;

    setDataset((prev) => ({

      ...prev,

      memories: prev.memories.map((m) =>

        m.id === id ? { ...m, isFavorite: nextVal } : m

      ),

    }));

    setSelectedMemory((prev) =>

      prev && prev.id === id ? { ...prev, isFavorite: nextVal } : prev

    );

    if (cloudMeta) {

      void toggleMemoryFavoriteDoc(cloudMeta.journalId, id, nextVal);

    }

  }



  function handleCreateCapsule(

    data: Omit<TimeCapsule, 'id' | 'createdAt' | 'isOpened'>

  ) {

    if (!ensureCanEdit()) return;

    const newCapsule: TimeCapsule = {

      ...data,

      id: `cap-${Date.now()}`,

      createdAt: getTodayIsoLocal(),

      isOpened: true,

    };

    setDataset((prev) => ({

      ...prev,

      capsules: [newCapsule, ...prev.capsules],

    }));

    if (cloudMeta) {

      void createCapsuleDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newCapsule);

    }

  }



  function handleOpenCapsule(capsule: TimeCapsule) {

    if (!capsule.isOpened && canEdit && user && cloudMeta) {

      void openCapsuleDoc(cloudMeta.journalId, capsule.id);

    }

    setReadingCapsule({ ...capsule, isOpened: true });

  }



  function handleDeleteCapsule(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      capsules: prev.capsules.filter((c) => c.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'capsules', id);

    }

  }



useEffect(() => {
setDataset((prev) => {
  const defaults: Milestone[] = [
    { id: 'seed-10-01', title: 'Sevgililik Yıl Dönümü', date: '2026-01-10', note: '', recurringYearly: true },
    { id: 'seed-14-02', title: 'Sevgililer Günü', date: '2026-02-14', note: '', recurringYearly: true },
    { id: 'seed-04-03', title: "Tarçın'ın Doğum Günü", date: '2026-03-04', note: '', recurringYearly: true },
    { id: 'seed-10-05', title: 'Psikologlar Günü', date: '2026-05-10', note: '', recurringYearly: true },
    { id: 'seed-17-05', title: "Maviş'in Doğum Günü", date: '2026-05-17', note: '', recurringYearly: true },
    { id: 'seed-19-12', title: 'Dünya İnşaat Mühendisleri Günü', date: '2026-12-19', note: '', recurringYearly: true },
  ];
  const existingKeys = new Set(prev.milestones.map((m) => `${m.title}|${m.date.slice(5)}`));
  const missing = defaults.filter((d) => !existingKeys.has(`${d.title}|${d.date.slice(5)}`));
  if (missing.length === 0) return prev;
  return { ...prev, milestones: [...prev.milestones, ...missing] };
});
}, []);

  function handleAddMilestone(data: Omit<Milestone, 'id'>) {

    if (!ensureCanEdit()) return;

    const newMilestone: Milestone = {

      ...data,

      id: `mil-${Date.now()}`,

    };

    setDataset((prev) => ({

      ...prev,

      milestones: [...prev.milestones, newMilestone],

    }));

    if (cloudMeta) {

      void createMilestoneDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newMilestone);

    }

  }



  function handleDeleteMilestone(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      milestones: prev.milestones.filter((m) => m.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'milestones', id);

    }

  }



  function handleAddBucketItem(

    data: Omit<BucketItem, 'id' | 'createdAt' | 'completed'>

  ) {

    if (!ensureCanEdit()) return;

    const newItem: BucketItem = {

      ...data,

      id: `buc-${Date.now()}`,

      completed: false,

      createdAt: getTodayIsoLocal(),

    };

    setDataset((prev) => ({

      ...prev,

      bucketList: [newItem, ...prev.bucketList],

    }));

    if (cloudMeta) {

      void createBucketDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newItem);

    }

  }



  function handleToggleBucketItem(id: string) {

    if (!ensureCanEdit()) return;

    const target = dataset.bucketList.find((item) => item.id === id);

    const nextVal = target ? !target.completed : true;

    setDataset((prev) => ({

      ...prev,

      bucketList: prev.bucketList.map((item) =>

        item.id === id ? { ...item, completed: nextVal } : item

      ),

    }));

    if (cloudMeta) {

      void toggleBucketDoc(cloudMeta.journalId, id, nextVal);

    }

  }



  function handleDeleteBucketItem(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      bucketList: prev.bucketList.filter((item) => item.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'bucketList', id);

    }

  }



  function handleAddWeddingTask(

    data: Omit<WeddingTask, 'id' | 'createdAt' | 'completed'>

  ) {

    if (!ensureCanEdit()) return;

    const newTask: WeddingTask = {

      ...data,

      id: `wed-${Date.now()}`,

      completed: false,

      createdAt: getTodayIsoLocal(),

    };

    setDataset((prev) => ({

      ...prev,

      weddingTasks: [newTask, ...prev.weddingTasks],

    }));

    if (cloudMeta) {

      void createWeddingTaskDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newTask);

    }

  }



  function handleToggleWeddingTask(id: string) {

    if (!ensureCanEdit()) return;

    const target = dataset.weddingTasks.find((t) => t.id === id);

    const nextVal = target ? !target.completed : true;

    setDataset((prev) => ({

      ...prev,

      weddingTasks: prev.weddingTasks.map((t) =>

        t.id === id ? { ...t, completed: nextVal } : t

      ),

    }));

    if (cloudMeta) {

      void toggleWeddingTaskDoc(cloudMeta.journalId, id, nextVal);

    }

  }



  function handleUpdateWeddingTask(

    id: string,

    data: Pick<WeddingTask, 'title' | 'category' | 'note'>

  ) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      weddingTasks: prev.weddingTasks.map((t) =>

        t.id === id ? { ...t, ...data } : t

      ),

    }));

    if (cloudMeta) {

      void updateWeddingTaskDoc(cloudMeta.journalId, id, data);

    }

  }



  function handleDeleteWeddingTask(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      weddingTasks: prev.weddingTasks.filter((t) => t.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'weddingTasks', id);

    }

  }



  function handleAddNote(data: Omit<LoveNote, 'id' | 'createdAt'>) {

    if (!ensureCanEdit()) return;

    const newNote: LoveNote = {

      ...data,

      id: `not-${Date.now()}`,

      createdAt: getTodayIsoLocal(),

    };

    setDataset((prev) => ({

      ...prev,

      loveNotes: [newNote, ...prev.loveNotes],

    }));

    if (cloudMeta) {

      void createLoveNoteDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newNote);

    }

  }



  function handleDeleteNote(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      loveNotes: prev.loveNotes.filter((n) => n.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'loveNotes', id);

    }

  }



  function handleAddSong(data: Omit<SongItem, 'id' | 'createdAt'>) {

    if (!ensureCanEdit()) return;

    const newSong: SongItem = {

      ...data,

      id: `sng-${Date.now()}`,

      createdAt: getTodayIsoLocal(),

    };

    setDataset((prev) => ({

      ...prev,

      songs: [newSong, ...prev.songs],

    }));

    if (cloudMeta) {

      void createSongDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newSong);

    }

  }



  function handleDeleteSong(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      songs: prev.songs.filter((s) => s.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'songs', id);

    }

  }



  function handleAddTerm(data: Omit<DictionaryTerm, 'id' | 'createdAt'>) {

    if (!ensureCanEdit()) return;

    const newTerm: DictionaryTerm = {

      ...data,

      id: `dic-${Date.now()}`,

      createdAt: getTodayIsoLocal(),

    };

    setDataset((prev) => ({

      ...prev,

      dictionary: [newTerm, ...prev.dictionary],

    }));

    if (cloudMeta) {

      void createDictionaryTermDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newTerm);

    }

  }



  function handleDeleteTerm(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      dictionary: prev.dictionary.filter((d) => d.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'dictionary', id);

    }

  }



  function handleAddVisitedPlace(data: Omit<VisitedPlace, 'id' | 'createdAt'>) {

    if (!ensureCanEdit()) return;

    const newPlace: VisitedPlace = {

      ...data,

      id: `plc-${Date.now()}`,

      createdAt: new Date().toISOString(),

    };

    setDataset((prev) => ({

      ...prev,

      visitedPlaces: [newPlace, ...prev.visitedPlaces],

    }));

    if (cloudMeta) {

      void createVisitedPlaceDoc(cloudMeta.journalId, user?.uid ?? "guest-role", newPlace);

    }

  }



  function handleDeleteVisitedPlace(id: string) {

    if (!ensureCanEdit()) return;

    setDataset((prev) => ({

      ...prev,

      visitedPlaces: prev.visitedPlaces.filter((p) => p.id !== id),

    }));

    if (cloudMeta) {

      void deleteSubDoc(cloudMeta.journalId, 'visitedPlaces', id);

    }

  }



  async function handleSubmitVisitorNote(payload: {

    authorName: string;

    category: VisitorNoteCategory;

    message: string;

  }): Promise<VisitorNote> {

    if (cloudMeta?.journalId) {

      const created = await createVisitorNoteDoc(cloudMeta.journalId, payload);

      if (canEdit) {

        setVisitorNotes((prev) => [created, ...prev]);

      }

      return created;

    }



    const fallbackNote: VisitorNote = {

      id: `vnote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

      authorName: (payload.authorName.trim() || 'Anonim ZiyaretÃƒÂ§i').slice(0, 80),

      category: payload.category,

      message: payload.message.trim().slice(0, 1000),

      createdAt: new Date().toISOString(),

    };

    try {

      const raw = localStorage.getItem(LOCAL_VISITOR_NOTES_KEY);

      const existing = raw ? (JSON.parse(raw) as VisitorNote[]) : [];

      localStorage.setItem(

        LOCAL_VISITOR_NOTES_KEY,

        JSON.stringify([fallbackNote, ...(Array.isArray(existing) ? existing : [])])

      );

    } catch {

      // Ignore localStorage restrictions

    }

    if (canEdit) {

      setVisitorNotes((prev) => [fallbackNote, ...prev]);

    }

    return fallbackNote;

  }



  function handleDeleteVisitorNote(id: string) {

    if (!ensureCanEdit()) return;

    setVisitorNotes((prev) => prev.filter((n) => n.id !== id));

    try {

      const raw = localStorage.getItem(LOCAL_VISITOR_NOTES_KEY);

      if (raw) {

        const parsed = JSON.parse(raw) as VisitorNote[];

        if (Array.isArray(parsed)) {

          localStorage.setItem(

            LOCAL_VISITOR_NOTES_KEY,

            JSON.stringify(parsed.filter((n) => n.id !== id))

          );

        }

      }

    } catch {

      // Ignore localStorage restrictions

    }

    if (cloudMeta) {

      void deleteVisitorNoteDoc(cloudMeta.journalId, id);

    }

  }



  function handleSaveProfile(profile: CoupleProfile) {

    if (!ensureCanEdit()) return;

    ownerPinRef.current = profile.pinCode ? { pinCode: profile.pinCode } : null;

    setDataset((prev) => ({ ...prev, profile }));

    if (cloudMeta) {

      void updateJournalProfileDoc(cloudMeta.journalId, profile);

    }

  }



  function handleResetSample() {

    if (!ensureCanEdit()) return;

    const fresh = resetJournalData();

    setDataset(removeIzmirAndIstanbulRecords(fresh));

    if (cloudMeta) {

      void importDatasetToCloud(cloudMeta.journalId, user?.uid ?? "guest-role", fresh);

    }

  }



  function handleOpenAddMemory() {

    if (!ensureCanEdit()) return;

    setEditingMemory(null);

    setIsMemoryFormOpen(true);

  }



  function handleOpenCreateCapsuleModal() {
    requireSectionRole('letters', () => {
      if (!ensureCanEdit()) return;

    setIsCreateCapsuleOpen(true);
    });
  }



  function handleOpenMapView() {
    setIsMapModalOpen(true);
  }



  const shareUrl =

    typeof window !== 'undefined'

      ? cloudMeta?.journalId

        ? `${window.location.origin}/?defter=${encodeURIComponent(cloudMeta.journalId)}`

        : window.location.origin

      : '/';



  const weddingCompletedCount = dataset.weddingTasks.filter((t) => t.completed).length;



  const backdropCoverSrc = dataset.profile.coverImageUrl || HERO_COVER_IMAGE;



  const content = (

    <div className="relative min-h-screen flex flex-col bg-[#09090B] text-[#F5F2EB] overflow-x-clip">

      {/* Subtle fixed translucent cover photo backdrop instead of flat black screen */}

      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">

        <img

          src={backdropCoverSrc}

          alt=""

          referrerPolicy="no-referrer"

          onError={(e) => {

            if (e.currentTarget.src !== window.location.origin + HERO_COVER_IMAGE) {

              e.currentTarget.src = HERO_COVER_IMAGE;

            }

          }}

          className="w-full h-full object-cover object-center opacity-25 scale-[1.02]"

        />

        <div className="absolute inset-0 bg-[#09090B]/65 bg-[radial-gradient(ellipse_at_top,_rgba(159,18,57,0.12),_transparent_58%)]" />

      </div>

      {isMapsQuotaExceeded && (

        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">

          <span>

            Google Maps Platform quota reached. If you are the app owner, visit{' '}

            <a

              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"

              target="_blank"

              rel="noopener noreferrer"

              className="underline font-semibold text-amber-950 hover:text-amber-800"

            >

              maps developer site

            </a>{' '}

            for instructions to update your account.

          </span>

        </div>

      )}



      <OfflineIndicator />



      <Header

        journalTitle={dataset.profile.journalTitle}

        shareUrl={shareUrl}

        canEdit={canEdit}

        onAddMemory={handleOpenAddMemory}

        onOpenMapView={handleOpenMapView}

        onOpenWedding={() => setIsWeddingModalOpen(true)}

        onOpenSpecialVault={handleOpenSpecialVault}

      
        sectionRole={sectionRoles[pendingGateTarget ?? 'special']}
        onRequestRoleGate={() => { sectionRoleGate.openGate(); }}
      />



      {permissionNotice && (

        <div className="border-b border-[#E2BF6B]/30 bg-[#171316]">

          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E2BF6B]">

            <span>{permissionNotice}</span>

            <button

              type="button"

              onClick={() => setPermissionNotice('')}

              aria-label="Bildirimi kapat"

              className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer"

            >

              <X className="w-3.5 h-3.5" />

            </button>

          </div>

        </div>

      )}



      <main className="relative z-10 flex-1">

        {activePage === '#ana-sayfa' && (

        <HeroSection

          profile={dataset.profile}

          memoryCount={dataset.memories.length}

          capsulesCount={dataset.capsules.length}

          weddingCompletedCount={weddingCompletedCount}

          weddingTotalCount={dataset.weddingTasks.length}

          milestones={dataset.milestones}
          onAddMilestone={handleAddMilestone}

          canEdit={canEdit}

          onOpenCapsuleModal={handleOpenCreateCapsuleModal}

          onOpenSettings={() => setIsSettingsOpen(true)}

          onOpenMapView={handleOpenMapView}

          onOpenSpecialVault={handleOpenSpecialVault}

          onOpenWedding={() => setIsWeddingModalOpen(true)}

          onOpenPrincePrincess={() => setIsPrincePrincessModalOpen(true)}

        />

        )}



        {activePage === '#ani-defteri' && (

        <MemorySection

          memories={dataset.memories}

          visitedPlaces={dataset.visitedPlaces}

          viewMode={memoryViewMode}

          canEdit={canEdit}

          onViewModeChange={setMemoryViewMode}

          onLikeMemory={handleLikeMemory}

          onSelectMemory={setSelectedMemory}

          onAddMemory={handleOpenAddMemory}

          onAddVisitedPlace={handleAddVisitedPlace}

          onDeleteVisitedPlace={handleDeleteVisitedPlace}

        />

        )}



        {activePage === '#zaman-kapsulu' && (

        <TimeCapsuleSection

          capsules={dataset.capsules}

          canEdit={canEdit}

          onCreateCapsule={handleOpenCreateCapsuleModal}

          onOpenCapsule={handleOpenCapsule}

          onDeleteCapsule={(id) => requireSectionRole('letters', () => handleDeleteCapsule(id))}

        
          sectionRole={sectionRoles.letters}
          onRequestRoleGate={() => { setPendingGateTarget('letters'); sectionRoleGate.openGate(); }}
        />

        )}



        {activePage === '#ortak-liste' && (

        <BucketListSection

          items={dataset.bucketList}

          canEdit={canEdit}

          onAddItem={(item) => requireSectionRole('bucket', () => (handleAddBucketItem)(item))}

          onDeleteItem={(id) => requireSectionRole('bucket', () => (handleDeleteBucketItem)(id))}

        
          sectionRole={sectionRoles.bucket}
          onRequestRoleGate={() => { setPendingGateTarget('bucket'); sectionRoleGate.openGate(); }}
        />

        )}



      {isMapModalOpen && (
        <div className="fixed inset-0 z-[9999] flex flex-col bg-[#0b0a0d]/95 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 sm:px-6 py-3 bg-[#141316]">
            <span className="font-serif text-lg text-[#F5F2EB]">Harita Görünümü</span>
            <button type="button" onClick={() => setIsMapModalOpen(false)} aria-label="Haritayı kapat" className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-semibold text-[#E2BF6B] hover:bg-zinc-800 cursor-pointer">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <VisitedMapTab places={dataset.visitedPlaces} canEdit={canEdit} onAddPlace={handleAddVisitedPlace} onDeletePlace={handleDeleteVisitedPlace} />
          </div>
        </div>
      )}
        {activePage === '#bize-ozel' && (

        <SpecialSpaceSection

          profile={dataset.profile}

          milestones={dataset.milestones}
          onAddMilestone={handleAddMilestone}

          loveNotes={dataset.loveNotes}

          songs={dataset.songs}

          dictionary={dataset.dictionary}

          visitedPlaces={dataset.visitedPlaces}

          canEdit={canEdit}
onTabChange={setSpecialTab}
          activeTab={specialTab}

          onDeleteMilestone={(arg) => requireSectionRole('special', () => (handleDeleteMilestone)(arg))}

          onAddNote={(arg) => requireSectionRole('special', () => (handleAddNote)(arg))}

          onDeleteNote={(arg) => requireSectionRole('special', () => (handleDeleteNote)(arg))}

          onAddSong={(arg) => requireSectionRole('special', () => (handleAddSong)(arg))}

          onDeleteSong={(arg) => requireSectionRole('special', () => (handleDeleteSong)(arg))}

          onAddTerm={(arg) => requireSectionRole('special', () => (handleAddTerm)(arg))}

          onDeleteTerm={(arg) => requireSectionRole('special', () => (handleDeleteTerm)(arg))}

          onAddVisitedPlace={(arg) => requireSectionRole('special', () => (handleAddVisitedPlace)(arg))}

          onDeleteVisitedPlace={(arg) => requireSectionRole('special', () => (handleDeleteVisitedPlace)(arg))}

        
          sectionRole={sectionRoles.special}
          onRequestRoleGate={() => { setPendingGateTarget('special'); sectionRoleGate.openGate(); }}
        />

        )}



        {activePage === '#oneri-notu' && (

        <VisitorNotesSection

          canEdit={canEdit}

          visitorNotes={visitorNotes}

          isLoadingVisitorNotes={isLoadingVisitorNotes}

          onSubmitNote={handleSubmitVisitorNote}

          onRefreshVisitorNotes={() => {

            if (cloudMeta && canEdit) {

              void loadVisitorNotesForOwner(cloudMeta.journalId);

            }

          }}

          onDeleteVisitorNote={handleDeleteVisitorNote}

        />

        )}



        </main>



      <footer className="relative z-10 border-t border-zinc-800 py-8 bg-[#09090B]/80">

        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">

          <p className="font-serif text-base text-zinc-300">

          </p>

          <div className="flex flex-wrap items-center gap-5">

            <button

              type="button"

              onClick={() => setIsWeddingModalOpen(true)}

              className="hover:text-[#F5F2EB] underline underline-offset-4 transition-colors cursor-pointer"

            >

            </button>

            <button

              type="button"

              onClick={handleOpenSpecialVault}

              className="hover:text-[#E2BF6B] underline underline-offset-4 transition-colors cursor-pointer"

            >

            </button>

          </div>

        </div>

      </footer>



      <MemoryModal

        memory={selectedMemory}

        canEdit={canEdit}

        onClose={() => setSelectedMemory(null)}

        onEdit={(memory) => {

          if (!ensureCanEdit()) return;

          setSelectedMemory(null);

          setEditingMemory(memory);

          setIsMemoryFormOpen(true);

        }}

        onToggleFavorite={() => {}}

        onDelete={handleDeleteMemory}

      />



      <MemoryFormModal

        isOpen={isMemoryFormOpen}

        editingMemory={editingMemory}

        onClose={() => {

          setIsMemoryFormOpen(false);

          setEditingMemory(null);

        }}

        onSave={handleSaveMemory}

      />



      <CreateCapsuleModal

        isOpen={isCreateCapsuleOpen}

        profile={dataset.profile}

        onClose={() => setIsCreateCapsuleOpen(false)}

        onSave={handleCreateCapsule}

      />



      <ReadCapsuleModal

        capsule={readingCapsule}

        onClose={() => setReadingCapsule(null)}

      />



      <WeddingChecklistModal

        isOpen={isWeddingModalOpen}

        tasks={dataset.weddingTasks}

        canEdit={canEdit}

        onClose={() => setIsWeddingModalOpen(false)}

        onAddTask={handleAddWeddingTask}

        onToggleTask={(id) => requireSectionRole('bucket', () => handleToggleWeddingTask(id))}

        onUpdateTask={(taskId, data) => requireSectionRole('bucket', () => handleUpdateWeddingTask(taskId, data))}

        onDeleteTask={handleDeleteWeddingTask}

      />



      <SpecialVaultModal

        isOpen={isSpecialVaultOpen}

        profile={dataset.profile}

        coupons={dataset.coupons}

        capsules={dataset.capsules}

        user={user}

        canEdit={canEdit}

        isCloudBusy={isCloudBusy}

        visits={visits}

        isLoadingVisits={isLoadingVisits}

        onRefreshVisits={() => {

          if (cloudMeta && canEdit) {

            void loadVisitsForOwner(cloudMeta.journalId);

          }

        }}

        visitorNotes={visitorNotes}

        isLoadingVisitorNotes={isLoadingVisitorNotes}

        onRefreshVisitorNotes={() => {

          if (cloudMeta && canEdit) {

            void loadVisitorNotesForOwner(cloudMeta.journalId);

          }

        }}

        onDeleteVisitorNote={handleDeleteVisitorNote}

        onClose={() => setIsSpecialVaultOpen(false)}

        onLockVault={handleLockSpecial}

        onOpenSettings={() => setIsSettingsOpen(true)}

        onOpenCapsule={handleOpenCapsule}

        onSignInGoogle={handleSignInGoogle}

        onSignOutGoogle={handleSignOutGoogle}

      />



      {isSpecialPinPromptOpen && (

        <PinLockScreen

          profile={dataset.profile}

          onUnlock={handleUnlockSpecial}

          onClose={() => setIsSpecialPinPromptOpen(false)}

        />

      )}



      <ProfileSettingsModal

        isOpen={isSettingsOpen}

        dataset={dataset}

        user={user}

        cloudMeta={cloudMeta}

        canEdit={canEdit}

        isCloudBusy={isCloudBusy}

        cloudStatusMessage={cloudStatusMessage}

        shareUrl={shareUrl}

        onClose={() => setIsSettingsOpen(false)}

        onSaveProfile={handleSaveProfile}

        onImportDataset={(imported) => {

          if (!ensureCanEdit()) return;

          const normalized: JournalDataset = {

            ...imported,

            profile: { ...STARTER_DATASET.profile, ...imported.profile },

            bucketList: Array.isArray(imported.bucketList)

              ? imported.bucketList

              : STARTER_DATASET.bucketList,

            weddingTasks: Array.isArray(imported.weddingTasks)

              ? imported.weddingTasks

              : STARTER_DATASET.weddingTasks,

            loveNotes: Array.isArray(imported.loveNotes)

              ? imported.loveNotes

              : STARTER_DATASET.loveNotes,

            coupons: Array.isArray(imported.coupons)

              ? imported.coupons

              : STARTER_DATASET.coupons,

            songs: Array.isArray(imported.songs)

              ? imported.songs

              : STARTER_DATASET.songs,

            dictionary: Array.isArray(imported.dictionary)

              ? imported.dictionary

              : STARTER_DATASET.dictionary,

            visitedPlaces: Array.isArray(imported.visitedPlaces)

              ? imported.visitedPlaces

              : STARTER_DATASET.visitedPlaces,

          };

          setDataset(removeIzmirAndIstanbulRecords(normalized));

          if (cloudMeta) {

            void importDatasetToCloud(cloudMeta.journalId, user?.uid ?? "guest-role", normalized);

          }

        }}

        onResetSample={handleResetSample}

        onSignInGoogle={handleSignInGoogle}

        onSignOutGoogle={handleSignOutGoogle}

        onLockVault={handleLockSpecial}

      />

    

  <PrincePrincessMemoryModal isOpen={isPrincePrincessModalOpen} onClose={() => setIsPrincePrincessModalOpen(false)} memories={dataset.memories} onSubmitMemory={handleAddPrincePrincessMemory} onUpdateMemory={handleUpdatePrincePrincessMemory} onDeleteMemory={handleDeletePrincePrincessMemory} />

    </div>

  );



  return content;

}











