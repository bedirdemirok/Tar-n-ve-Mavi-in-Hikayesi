import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BucketListSection } from './components/BucketListSection';
import { CreateCapsuleModal, ReadCapsuleModal } from './components/CapsuleModal';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MemoryFormModal } from './components/MemoryFormModal';
import { MemoryModal } from './components/MemoryModal';
import { MemorySection, MemoryViewMode } from './components/MemorySection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PinLockScreen } from './components/PinLockScreen';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { SpecialSpaceSection, SpecialTab } from './components/SpecialSpaceSection';
import { TimeCapsuleSection } from './components/TimeCapsuleSection';
import { CAPSULE_SEAL_IMAGE, HERO_COVER_IMAGE, STARTER_DATASET } from './data/starterData';
import { auth, googleProvider } from './firebase';
import {
  createBucketDoc,
  createCapsuleDoc,
  createCouponDoc,
  createDictionaryTermDoc,
  createLoveNoteDoc,
  createMemoryDoc,
  createMilestoneDoc,
  createQuizQuestionDoc,
  createSongDoc,
  createVisitedPlaceDoc,
  deleteSubDoc,
  findOrCreateJournalForUser,
  importDatasetToCloud,
  JournalMeta,
  openCapsuleDoc,
  requestEditPermissionDoc,
  setPartnerEditPermissionDoc,
  subscribeToJournal,
  toggleBucketDoc,
  toggleCouponDoc,
  toggleMemoryFavoriteDoc,
  updateJournalProfileDoc,
  updateMemoryDoc,
  updatePartnerInviteEmailDoc,
} from './services/journalSync';
import {
  BucketItem,
  CoupleProfile,
  CouponItem,
  DictionaryTerm,
  JournalDataset,
  LoveNote,
  MemoryEntry,
  Milestone,
  QuizQuestion,
  SongItem,
  TimeCapsule,
  VisitedPlace,
} from './types';
import { getTodayIsoLocal, isCapsuleUnlocked } from './utils/date';
import { warmOfflineAssetCache } from './utils/offlineCache';
import { loadJournalData, resetJournalData, saveJournalData } from './utils/storage';

const SESSION_UNLOCK_KEY = 'bizim_defterimiz_unlocked_v1';
const INVITE_SESSION_KEY = 'bizim_defterimiz_invite_id';
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export default function App() {
  const [dataset, setDataset] = useState<JournalDataset>(() => loadJournalData());
  const latestDatasetRef = useRef<JournalDataset>(dataset);
  latestDatasetRef.current = dataset;

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [cloudMeta, setCloudMeta] = useState<JournalMeta | null>(null);
  const [isCloudBusy, setIsCloudBusy] = useState(false);
  const [cloudStatusMessage, setCloudStatusMessage] = useState('');
  const [permissionNotice, setPermissionNotice] = useState('');

  const [selectedMemory, setSelectedMemory] = useState<MemoryEntry | null>(null);
  const [isMemoryFormOpen, setIsMemoryFormOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<MemoryEntry | null>(null);

  const [isCreateCapsuleOpen, setIsCreateCapsuleOpen] = useState(false);
  const [readingCapsule, setReadingCapsule] = useState<TimeCapsule | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [memoryViewMode, setMemoryViewMode] = useState<MemoryViewMode>('gallery');
  const [specialTab, setSpecialTab] = useState<SpecialTab>('jar');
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

  const isOwner = !user || !cloudMeta || cloudMeta.ownerId === user.uid;
  const canEdit = !user || !cloudMeta || isOwner || cloudMeta.partnerCanEdit === true;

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

  // Capture invite ?defter=<journalId> on initial load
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

  // Auth & live Firestore sync
  useEffect(() => {
    let unsubJournal: (() => void) | null = null;
    let cancelled = false;

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      if (unsubJournal) {
        unsubJournal();
        unsubJournal = null;
      }

      setUser(nextUser);
      if (!nextUser) {
        setCloudMeta(null);
        setCloudStatusMessage('');
        return;
      }

      setIsCloudBusy(true);
      setCloudStatusMessage('Bulut arşivi eşleniyor...');

      let invitedId: string | null = null;
      try {
        invitedId = sessionStorage.getItem(INVITE_SESSION_KEY);
      } catch {
        invitedId = null;
      }

      void findOrCreateJournalForUser(nextUser, latestDatasetRef.current, invitedId)
        .then((meta) => {
          if (cancelled) return;
          setCloudMeta(meta);
          setCloudStatusMessage(
            navigator.onLine
              ? 'Bulut ile anlık senkronizasyon aktif.'
              : 'Çevrimdışı mod — cihazdaki önbellekten görüntüleniyor.'
          );
          setIsCloudBusy(false);

          unsubJournal = subscribeToJournal(
            meta.journalId,
            (nextMeta) => {
              setCloudMeta(nextMeta);
            },
            (patch) => {
              setDataset((prev) => ({ ...prev, ...patch }));
            }
          );
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setIsCloudBusy(false);
          setCloudStatusMessage(
            !navigator.onLine
              ? 'Çevrimdışı mod — cihazdaki önbellekten görüntüleniyor.'
              : err instanceof Error
              ? err.message
              : 'Bulut senkronizasyonu başlatılamadı.'
          );
        });
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (unsubJournal) unsubJournal();
    };
  }, [onlineRetryTick]);

  const handleUnlock = useCallback(() => {
    setIsUnlocked(true);
    try {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, []);

  const handleLockNow = useCallback(() => {
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore
    }
  }, []);

  async function handleSignInGoogle() {
    setIsCloudBusy(true);
    setCloudStatusMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      setIsCloudBusy(false);
      setCloudStatusMessage(
        err instanceof Error
          ? 'Google girişi tamamlanamadı veya pencere kapatıldı.'
          : 'Giriş yapılamadı.'
      );
    }
  }

  async function handleSignOutGoogle() {
    setIsCloudBusy(true);
    try {
      await signOut(auth);
      setCloudMeta(null);
      setCloudStatusMessage('Oturum kapatıldı; yerel modda çalışıyor.');
    } finally {
      setIsCloudBusy(false);
    }
  }

  async function handleUpdatePartnerEmail(email: string) {
    if (!cloudMeta || !isOwner) return;
    setIsCloudBusy(true);
    try {
      await updatePartnerInviteEmailDoc(cloudMeta.journalId, email);
    } finally {
      setIsCloudBusy(false);
    }
  }

  async function handleRequestEditPermission(note = '') {
    if (!cloudMeta || isOwner) return;
    setIsCloudBusy(true);
    try {
      await requestEditPermissionDoc(cloudMeta.journalId, note);
      setPermissionNotice('Düzenleme yetkisi isteğin yöneticiye iletildi.');
    } finally {
      setIsCloudBusy(false);
    }
  }

  async function handleSetPartnerEditPermission(nextCanEdit: boolean) {
    if (!cloudMeta || !isOwner) return;
    setIsCloudBusy(true);
    try {
      await setPartnerEditPermissionDoc(cloudMeta.journalId, nextCanEdit);
      setPermissionNotice(
        nextCanEdit
          ? 'Birgül için düzenleme yetkisi açıldı.'
          : 'Düzenleme yetkisi yönetici kontrolüne geri alındı.'
      );
    } finally {
      setIsCloudBusy(false);
    }
  }

  function ensureCanEdit(): boolean {
    if (canEdit) return true;
    setPermissionNotice(
      'Bu arşiv şu an salt okunur modda. Değişiklik yapmak için "Yetki İste" butonunu kullanabilirsin.'
    );
    return false;
  }

  const lockedCapsulesCount = dataset.capsules.filter(
    (c) => !isCapsuleUnlocked(c.unlockDate)
  ).length;
  const readyCapsulesCount = dataset.capsules.filter(
    (c) => isCapsuleUnlocked(c.unlockDate) && !c.isOpened
  ).length;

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
      if (user && cloudMeta) {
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
    if (user && cloudMeta) {
      void createMemoryDoc(cloudMeta.journalId, user.uid, newMemory);
    }
  }

  function handleDeleteMemory(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      memories: prev.memories.filter((m) => m.id !== id),
    }));
    if (user && cloudMeta) {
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
    if (user && cloudMeta) {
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
      isOpened: false,
    };
    setDataset((prev) => ({
      ...prev,
      capsules: [newCapsule, ...prev.capsules],
    }));
    if (user && cloudMeta) {
      void createCapsuleDoc(cloudMeta.journalId, user.uid, newCapsule);
    }
  }

  function handleOpenCapsule(capsule: TimeCapsule) {
    if (!capsule.isOpened && canEdit) {
      setDataset((prev) => ({
        ...prev,
        capsules: prev.capsules.map((c) =>
          c.id === capsule.id ? { ...c, isOpened: true } : c
        ),
      }));
      if (user && cloudMeta) {
        void openCapsuleDoc(cloudMeta.journalId, capsule.id);
      }
      setReadingCapsule({ ...capsule, isOpened: true });
      return;
    }
    setReadingCapsule(capsule);
  }

  function handleDeleteCapsule(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      capsules: prev.capsules.filter((c) => c.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'capsules', id);
    }
  }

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
    if (user && cloudMeta) {
      void createMilestoneDoc(cloudMeta.journalId, user.uid, newMilestone);
    }
  }

  function handleDeleteMilestone(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
    if (user && cloudMeta) {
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
    if (user && cloudMeta) {
      void createBucketDoc(cloudMeta.journalId, user.uid, newItem);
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
    if (user && cloudMeta) {
      void toggleBucketDoc(cloudMeta.journalId, id, nextVal);
    }
  }

  function handleDeleteBucketItem(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      bucketList: prev.bucketList.filter((item) => item.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'bucketList', id);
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
    if (user && cloudMeta) {
      void createLoveNoteDoc(cloudMeta.journalId, user.uid, newNote);
    }
  }

  function handleDeleteNote(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      loveNotes: prev.loveNotes.filter((n) => n.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'loveNotes', id);
    }
  }

  function handleAddCoupon(data: Omit<CouponItem, 'id' | 'createdAt' | 'isUsed'>) {
    if (!ensureCanEdit()) return;
    const newCoupon: CouponItem = {
      ...data,
      id: `cup-${Date.now()}`,
      isUsed: false,
      createdAt: getTodayIsoLocal(),
    };
    setDataset((prev) => ({
      ...prev,
      coupons: [newCoupon, ...prev.coupons],
    }));
    if (user && cloudMeta) {
      void createCouponDoc(cloudMeta.journalId, user.uid, newCoupon);
    }
  }

  function handleToggleCoupon(id: string) {
    if (!ensureCanEdit()) return;
    const target = dataset.coupons.find((c) => c.id === id);
    const nextUsed = target ? !target.isUsed : true;
    const usedAt = nextUsed ? getTodayIsoLocal() : undefined;

    setDataset((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          isUsed: nextUsed,
          usedAt,
        };
      }),
    }));
    if (user && cloudMeta) {
      void toggleCouponDoc(cloudMeta.journalId, id, nextUsed, usedAt);
    }
  }

  function handleDeleteCoupon(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      coupons: prev.coupons.filter((c) => c.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'coupons', id);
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
    if (user && cloudMeta) {
      void createSongDoc(cloudMeta.journalId, user.uid, newSong);
    }
  }

  function handleDeleteSong(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      songs: prev.songs.filter((s) => s.id !== id),
    }));
    if (user && cloudMeta) {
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
    if (user && cloudMeta) {
      void createDictionaryTermDoc(cloudMeta.journalId, user.uid, newTerm);
    }
  }

  function handleDeleteTerm(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      dictionary: prev.dictionary.filter((d) => d.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'dictionary', id);
    }
  }

  function handleAddQuestion(data: Omit<QuizQuestion, 'id'>) {
    if (!ensureCanEdit()) return;
    const newQ: QuizQuestion = {
      ...data,
      id: `q-${Date.now()}`,
    };
    setDataset((prev) => ({
      ...prev,
      quizQuestions: [...prev.quizQuestions, newQ],
    }));
    if (user && cloudMeta) {
      void createQuizQuestionDoc(cloudMeta.journalId, user.uid, newQ);
    }
  }

  function handleDeleteQuestion(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      quizQuestions: prev.quizQuestions.filter((q) => q.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'quizQuestions', id);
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
    if (user && cloudMeta) {
      void createVisitedPlaceDoc(cloudMeta.journalId, user.uid, newPlace);
    }
  }

  function handleDeleteVisitedPlace(id: string) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({
      ...prev,
      visitedPlaces: prev.visitedPlaces.filter((p) => p.id !== id),
    }));
    if (user && cloudMeta) {
      void deleteSubDoc(cloudMeta.journalId, 'visitedPlaces', id);
    }
  }

  function handleSaveProfile(profile: CoupleProfile) {
    if (!ensureCanEdit()) return;
    setDataset((prev) => ({ ...prev, profile }));
    if (user && cloudMeta) {
      void updateJournalProfileDoc(cloudMeta.journalId, profile);
    }
  }

  function handleResetSample() {
    if (!ensureCanEdit()) return;
    const fresh = resetJournalData();
    setDataset(fresh);
    if (user && cloudMeta) {
      void importDatasetToCloud(cloudMeta.journalId, user.uid, fresh);
    }
  }

  function handleOpenAddMemory() {
    if (!ensureCanEdit()) return;
    setEditingMemory(null);
    setIsMemoryFormOpen(true);
  }

  function handleOpenCreateCapsuleModal() {
    if (!ensureCanEdit()) return;
    setIsCreateCapsuleOpen(true);
  }

  function handleOpenMapView() {
    setMemoryViewMode('map');
    window.requestAnimationFrame(() => {
      document.getElementById('ani-defteri')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (dataset.profile.pinEnabled && !isUnlocked) {
    return <PinLockScreen profile={dataset.profile} onUnlock={handleUnlock} />;
  }

  const content = (
    <div className="min-h-screen flex flex-col bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(159,18,57,0.11),_transparent_55%)] text-[#F5F2EB]">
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
        onAddMemory={handleOpenAddMemory}
        onOpenMapView={handleOpenMapView}
      />

      {/* Permission & Request Banner */}
      {user && cloudMeta && isOwner && cloudMeta.editRequestedAt && (
        <div className="border-b border-[#9F1239]/40 bg-[#141115]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-[#F5F2EB]">
              <ShieldCheck className="w-4 h-4 text-[#E2BF6B] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <div>
                <span className="font-medium">Birgül düzenleme yetkisi istiyor.</span>
                {cloudMeta.editRequestNote && (
                  <span className="ml-2 text-zinc-300 italic">“{cloudMeta.editRequestNote}”</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCloudBusy}
                onClick={() => void handleSetPartnerEditPermission(true)}
                className="px-3.5 py-1.5 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
              >
                Yetki Ver
              </button>
              <button
                type="button"
                disabled={isCloudBusy}
                onClick={() => void handleSetPartnerEditPermission(false)}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Şimdi Değil
              </button>
            </div>
          </div>
        </div>
      )}

      {user && cloudMeta && isOwner && cloudMeta.partnerCanEdit && !cloudMeta.editRequestedAt && (
        <div className="border-b border-zinc-800/80 bg-[#111013]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-300">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
              Birgül için düzenleme yetkisi açık.
            </span>
            <button
              type="button"
              disabled={isCloudBusy}
              onClick={() => void handleSetPartnerEditPermission(false)}
              className="px-3 py-1 rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-200 hover:bg-zinc-800 cursor-pointer"
            >
              Yetkiyi Geri Al
            </button>
          </div>
        </div>
      )}

      {user && cloudMeta && !isOwner && !cloudMeta.partnerCanEdit && (
        <div className="border-b border-zinc-800/80 bg-[#111013]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-300">
            <span>
              {cloudMeta.editRequestedAt
                ? 'Yetki isteğin Bedir’e iletildi — onay bekleniyor.'
                : 'Salt Okunur Mod — Arşivi görüntüleyebilir, oyun oynayabilir ve kapsülleri okuyabilirsin.'}
            </span>
            <button
              type="button"
              disabled={isCloudBusy}
              onClick={() => void handleRequestEditPermission()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{cloudMeta.editRequestedAt ? 'İsteği Yenile' : 'Yetki İste'}</span>
            </button>
          </div>
        </div>
      )}

      {permissionNotice && (
        <div className="border-b border-[#E2BF6B]/30 bg-[#171316]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E2BF6B]">
            <span>{permissionNotice}</span>
            <div className="flex items-center gap-2">
              {user && cloudMeta && !isOwner && !cloudMeta.partnerCanEdit && (
                <button
                  type="button"
                  disabled={isCloudBusy}
                  onClick={() => void handleRequestEditPermission()}
                  className="px-3 py-1 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                >
                  Yetki İste
                </button>
              )}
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
        </div>
      )}

      <main className="flex-1">
        <HeroSection
          profile={dataset.profile}
          memoryCount={dataset.memories.length}
          lockedCapsulesCount={lockedCapsulesCount}
          readyCapsulesCount={readyCapsulesCount}
          milestones={dataset.milestones}
          onOpenCapsuleModal={handleOpenCreateCapsuleModal}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenMapView={handleOpenMapView}
        />

        <MemorySection
          memories={dataset.memories}
          visitedPlaces={dataset.visitedPlaces}
          viewMode={memoryViewMode}
          onViewModeChange={setMemoryViewMode}
          onSelectMemory={setSelectedMemory}
          onToggleFavorite={handleToggleFavorite}
          onAddMemory={handleOpenAddMemory}
          onAddVisitedPlace={handleAddVisitedPlace}
          onDeleteVisitedPlace={handleDeleteVisitedPlace}
        />

        <TimeCapsuleSection
          capsules={dataset.capsules}
          onCreateCapsule={handleOpenCreateCapsuleModal}
          onOpenCapsule={handleOpenCapsule}
          onDeleteCapsule={handleDeleteCapsule}
        />

        <BucketListSection
          items={dataset.bucketList}
          onAddItem={handleAddBucketItem}
          onToggleItem={handleToggleBucketItem}
          onDeleteItem={handleDeleteBucketItem}
        />

        <SpecialSpaceSection
          profile={dataset.profile}
          milestones={dataset.milestones}
          loveNotes={dataset.loveNotes}
          coupons={dataset.coupons}
          songs={dataset.songs}
          dictionary={dataset.dictionary}
          quizQuestions={dataset.quizQuestions}
          visitedPlaces={dataset.visitedPlaces}
          activeTab={specialTab}
          onTabChange={setSpecialTab}
          onAddMilestone={handleAddMilestone}
          onDeleteMilestone={handleDeleteMilestone}
          onAddNote={handleAddNote}
          onDeleteNote={handleDeleteNote}
          onAddCoupon={handleAddCoupon}
          onToggleCoupon={handleToggleCoupon}
          onDeleteCoupon={handleDeleteCoupon}
          onAddSong={handleAddSong}
          onDeleteSong={handleDeleteSong}
          onAddTerm={handleAddTerm}
          onDeleteTerm={handleDeleteTerm}
          onAddQuestion={handleAddQuestion}
          onDeleteQuestion={handleDeleteQuestion}
          onAddVisitedPlace={handleAddVisitedPlace}
          onDeleteVisitedPlace={handleDeleteVisitedPlace}
        />
      </main>

      <footer className="border-t border-zinc-800 py-8 bg-[#09090B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <p className="font-serif text-base text-zinc-300">
            {dataset.profile.partnerOneName} &amp; {dataset.profile.partnerTwoName} · Ortak Anı
            Defteri ve Zaman Kapsülü
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {dataset.profile.pinEnabled && (
              <button
                type="button"
                onClick={handleLockNow}
                className="hover:text-[#F5F2EB] underline underline-offset-4 transition-colors cursor-pointer"
              >
                Defteri Kilitle
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-[#F5F2EB] underline underline-offset-4 transition-colors cursor-pointer"
            >
              Defteri Özelleştir · Bulut &amp; Yedek
            </button>
          </div>
        </div>
      </footer>

      <MemoryModal
        memory={selectedMemory}
        onClose={() => setSelectedMemory(null)}
        onEdit={(memory) => {
          if (!ensureCanEdit()) return;
          setSelectedMemory(null);
          setEditingMemory(memory);
          setIsMemoryFormOpen(true);
        }}
        onDelete={handleDeleteMemory}
        onToggleFavorite={handleToggleFavorite}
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

      <ProfileSettingsModal
        isOpen={isSettingsOpen}
        dataset={dataset}
        user={user}
        cloudMeta={cloudMeta}
        canEdit={canEdit}
        isCloudBusy={isCloudBusy}
        cloudStatusMessage={cloudStatusMessage}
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
            quizQuestions: Array.isArray(imported.quizQuestions)
              ? imported.quizQuestions
              : STARTER_DATASET.quizQuestions,
            visitedPlaces: Array.isArray(imported.visitedPlaces)
              ? imported.visitedPlaces
              : STARTER_DATASET.visitedPlaces,
          };
          setDataset(normalized);
          if (user && cloudMeta) {
            void importDatasetToCloud(cloudMeta.journalId, user.uid, normalized);
          }
        }}
        onResetSample={handleResetSample}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onUpdatePartnerEmail={handleUpdatePartnerEmail}
        onRequestEditPermission={handleRequestEditPermission}
        onSetPartnerEditPermission={handleSetPartnerEditPermission}
        onLockNow={handleLockNow}
      />
    </div>
  );

  if (MAPS_API_KEY && isOnline) {
    return (
      <APIProvider
        apiKey={MAPS_API_KEY}
        language="tr"
        region="TR"
        libraries={['places', 'marker']}
      >
        {content}
      </APIProvider>
    );
  }

  return content;
}
