import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { STARTER_DATASET } from '../data/starterData';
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
} from '../types';
import { getTodayIsoLocal } from '../utils/date';

export interface JournalMeta {
  journalId: string;
  ownerId: string;
  ownerEmail: string;
  partnerId: string;
  partnerEmail: string;
  partnerCanEdit: boolean;
  editRequestedAt: string;
  editRequestNote: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  if (VALID_ID_RE.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}`;
}

function toIsoDate(val?: string): string {
  if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  return getTodayIsoLocal();
}

function timestampToIsoString(value: unknown, fallback: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) return value;
  return fallback;
}

function serializeProfile(profile: CoupleProfile) {
  const safeImage =
    typeof profile.coverImageUrl === 'string' && profile.coverImageUrl.length <= 440_000
      ? profile.coverImageUrl
      : '';
  return {
    partnerOneName: (profile.partnerOneName || 'Birgül').slice(0, 40),
    partnerTwoName: (profile.partnerTwoName || 'Bedir').slice(0, 40),
    journalTitle: (profile.journalTitle || 'Birgül & Bedir').slice(0, 80),
    startDate: toIsoDate(profile.startDate),
    coverQuote: (profile.coverQuote || '').slice(0, 300),
    subtitle: (profile.subtitle || '').slice(0, 400),
    coverImageUrl: safeImage,
    pinEnabled: Boolean(profile.pinEnabled),
    pinCode: profile.pinEnabled
      ? (profile.pinCode && profile.pinCode.length >= 4 ? profile.pinCode : '1001').slice(0, 8)
      : (profile.pinCode || '').slice(0, 8),
    pinHint: (profile.pinHint || '').slice(0, 120),
  };
}

function deserializeProfile(raw: Record<string, unknown> | undefined): CoupleProfile {
  const base = STARTER_DATASET.profile;
  if (!raw) return base;
  return {
    partnerOneName: typeof raw.partnerOneName === 'string' && raw.partnerOneName ? raw.partnerOneName : base.partnerOneName,
    partnerTwoName: typeof raw.partnerTwoName === 'string' && raw.partnerTwoName ? raw.partnerTwoName : base.partnerTwoName,
    journalTitle: typeof raw.journalTitle === 'string' && raw.journalTitle ? raw.journalTitle : base.journalTitle,
    startDate: typeof raw.startDate === 'string' && raw.startDate ? raw.startDate : base.startDate,
    coverQuote: typeof raw.coverQuote === 'string' ? raw.coverQuote : base.coverQuote,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : base.subtitle,
    coverImageUrl:
      typeof raw.coverImageUrl === 'string' && raw.coverImageUrl.length > 0
        ? raw.coverImageUrl
        : undefined,
    pinEnabled: typeof raw.pinEnabled === 'boolean' ? raw.pinEnabled : base.pinEnabled,
    pinCode: typeof raw.pinCode === 'string' && raw.pinCode.length >= 4 ? raw.pinCode : base.pinCode,
    pinHint:
      typeof raw.pinHint === 'string' && !raw.pinHint.includes('1001')
        ? raw.pinHint
        : base.pinHint,
  };
}

function makeMemoryPayload(uid: string, item: MemoryEntry, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 160),
    date: toIsoDate(item.date),
    location: (item.location || '').slice(0, 140),
    category: item.category,
    story: item.story.slice(0, 4000),
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl.length <= 440_000 ? item.imageUrl : '',
    isFavorite: Boolean(item.isFavorite),
    recordedAt: (item.createdAt || new Date().toISOString()).slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeCapsulePayload(uid: string, item: TimeCapsule, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 160),
    author: item.author.slice(0, 80),
    recipient: item.recipient.slice(0, 80),
    unlockDate: toIsoDate(item.unlockDate),
    recordedDate: toIsoDate(item.createdAt),
    message: item.message.slice(0, 5000),
    hint: (item.hint || '').slice(0, 240),
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl.length <= 440_000 ? item.imageUrl : '',
    isOpened: Boolean(item.isOpened),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeMilestonePayload(uid: string, item: Milestone, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 120),
    date: toIsoDate(item.date),
    note: (item.note || '').slice(0, 400),
    recurringYearly: Boolean(item.recurringYearly),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeBucketPayload(uid: string, item: BucketItem, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 200),
    category: item.category,
    note: (item.note || '').slice(0, 500),
    completed: Boolean(item.completed),
    recordedDate: toIsoDate(item.createdAt),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeLoveNotePayload(uid: string, item: LoveNote, isCreate: boolean) {
  const base = {
    authorId: uid,
    text: item.text.slice(0, 1000),
    author: item.author.slice(0, 80),
    recordedDate: toIsoDate(item.createdAt),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeCouponPayload(uid: string, item: CouponItem, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 140),
    description: (item.description || '').slice(0, 400),
    issuer: item.issuer.slice(0, 80),
    isUsed: Boolean(item.isUsed),
    usedAt: (item.usedAt || '').slice(0, 20),
    recordedDate: toIsoDate(item.createdAt),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeSongPayload(uid: string, item: SongItem, isCreate: boolean) {
  const base = {
    authorId: uid,
    title: item.title.slice(0, 140),
    artist: item.artist.slice(0, 140),
    note: (item.note || '').slice(0, 500),
    url: (item.url || '').slice(0, 400),
    recordedDate: toIsoDate(item.createdAt),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeDictionaryPayload(uid: string, item: DictionaryTerm, isCreate: boolean) {
  const base = {
    authorId: uid,
    term: item.term.slice(0, 100),
    meaning: item.meaning.slice(0, 500),
    example: (item.example || '').slice(0, 300),
    recordedDate: toIsoDate(item.createdAt),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeQuizPayload(uid: string, item: QuizQuestion, isCreate: boolean) {
  const opts = item.options.slice(0, 4).map((o) => o.slice(0, 140));
  while (opts.length < 2) opts.push('Seçenek');
  const safeCorrect = Math.max(0, Math.min(item.correctIndex, opts.length - 1));
  const base = {
    authorId: uid,
    question: item.question.slice(0, 300),
    options: opts,
    correctIndex: safeCorrect,
    explanation: (item.explanation || '').slice(0, 400),
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

function makeVisitedPlacePayload(uid: string, item: VisitedPlace, isCreate: boolean) {
  const base = {
    authorId: uid,
    name: item.name.slice(0, 140),
    city: (item.city || '').slice(0, 120),
    country: (item.country || '').slice(0, 120),
    lat: Number(item.lat),
    lng: Number(item.lng),
    placeId: (item.placeId || '').slice(0, 200),
    visitDate: toIsoDate(item.visitDate),
    note: (item.note || '').slice(0, 600),
    category: item.category,
    updatedAt: serverTimestamp(),
  };
  return isCreate ? { ...base, createdAt: serverTimestamp() } : base;
}

async function seedDatasetIntoJournal(journalId: string, uid: string, dataset: JournalDataset) {
  const ops: { ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [];

  for (const m of dataset.memories) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'memories', sanitizeId(m.id, 'mem')),
      data: makeMemoryPayload(uid, m, true),
    });
  }
  for (const c of dataset.capsules) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'capsules', sanitizeId(c.id, 'cap')),
      data: makeCapsulePayload(uid, c, true),
    });
  }
  for (const mil of dataset.milestones) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'milestones', sanitizeId(mil.id, 'mil')),
      data: makeMilestonePayload(uid, mil, true),
    });
  }
  for (const b of dataset.bucketList) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'bucketList', sanitizeId(b.id, 'buc')),
      data: makeBucketPayload(uid, b, true),
    });
  }
  for (const n of dataset.loveNotes) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'loveNotes', sanitizeId(n.id, 'not')),
      data: makeLoveNotePayload(uid, n, true),
    });
  }
  for (const cp of dataset.coupons) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'coupons', sanitizeId(cp.id, 'cup')),
      data: makeCouponPayload(uid, cp, true),
    });
  }
  for (const s of dataset.songs) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'songs', sanitizeId(s.id, 'sng')),
      data: makeSongPayload(uid, s, true),
    });
  }
  for (const d of dataset.dictionary) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'dictionary', sanitizeId(d.id, 'dic')),
      data: makeDictionaryPayload(uid, d, true),
    });
  }
  for (const q of dataset.quizQuestions) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'quizQuestions', sanitizeId(q.id, 'q')),
      data: makeQuizPayload(uid, q, true),
    });
  }
  for (const p of dataset.visitedPlaces) {
    ops.push({
      ref: doc(db, 'journals', journalId, 'visitedPlaces', sanitizeId(p.id, 'plc')),
      data: makeVisitedPlacePayload(uid, p, true),
    });
  }

  for (let i = 0; i < ops.length; i += 350) {
    const chunk = ops.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `journals/${journalId}`);
    }
  }
}

const CLOUD_META_CACHE_PREFIX = 'bizim_defter_cloud_meta_';

function saveCachedJournalMeta(uid: string, meta: JournalMeta): void {
  try {
    localStorage.setItem(`${CLOUD_META_CACHE_PREFIX}${uid}`, JSON.stringify(meta));
  } catch {
    // Ignore storage issues
  }
}

function loadCachedJournalMeta(uid: string): JournalMeta | null {
  try {
    const raw = localStorage.getItem(`${CLOUD_META_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JournalMeta>;
    if (parsed && typeof parsed.journalId === 'string' && parsed.journalId.length > 0) {
      return {
        journalId: parsed.journalId,
        ownerId: String(parsed.ownerId || ''),
        ownerEmail: String(parsed.ownerEmail || ''),
        partnerId: String(parsed.partnerId || ''),
        partnerEmail: String(parsed.partnerEmail || ''),
        partnerCanEdit: Boolean(parsed.partnerCanEdit),
        editRequestedAt: String(parsed.editRequestedAt || ''),
        editRequestNote: String(parsed.editRequestNote || ''),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function isOfflineNetworkError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

async function ensureCuratedCloudItems(journalId: string, uid: string) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const storageKey = `bizim_defter_cloud_curated_${journalId}`;
  let syncedIds = new Set<string>();
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) syncedIds = new Set(JSON.parse(raw) as string[]);
  } catch {
    syncedIds = new Set();
  }

  const newlySynced: string[] = [];

  for (const memId of [
    'mem-c180-sivas',
    'mem-asker-donusu-sivas',
    'mem-kahve-nisan-sivas',
    'mem-kardesler-tepesi-cicek',
    'mem-demirok-villasi-aksam-yemegi',
    'mem-cumhuriyet-yuksek-lisans',
    'mem-behrampasa-otel-sivas',
  ]) {
    const mem = STARTER_DATASET.memories.find((m) => m.id === memId);
    if (mem && !syncedIds.has(mem.id)) {
      try {
        const ref = doc(db, 'journals', journalId, 'memories', mem.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, makeMemoryPayload(uid, mem, true));
        }
        newlySynced.push(mem.id);
      } catch {
        // Non-fatal
      }
    }
  }

  if (!syncedIds.has('mem-c180-sivas-merkez-v1')) {
    try {
      const ref = doc(db, 'journals', journalId, 'memories', 'mem-c180-sivas');
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().location === 'Sivas') {
        await updateDoc(ref, {
          location: 'Merkez, Sivas',
          updatedAt: serverTimestamp(),
        });
      }
      newlySynced.push('mem-c180-sivas-merkez-v1');
    } catch {
      // Non-fatal
    }
  }

  for (const plcId of [
    'plc-sivas-ugurlama',
    'plc-sivas-kavusma',
    'plc-sivas-kahve-efendi',
    'plc-kardesler-tepesi',
    'plc-karsiyaka-demirok-villasi',
    'plc-sivas-cumhuriyet-univ',
    'plc-sivas-behrampasa-otel',
  ]) {
    const plc = STARTER_DATASET.visitedPlaces.find((p) => p.id === plcId);
    if (plc && !syncedIds.has(plc.id)) {
      try {
        const ref = doc(db, 'journals', journalId, 'visitedPlaces', plc.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, makeVisitedPlacePayload(uid, plc, true));
        }
        newlySynced.push(plc.id);
      } catch {
        // Non-fatal
      }
    }
  }

  if (!syncedIds.has('plc-sivas-ugurlama-merkez-v1')) {
    try {
      const ref = doc(db, 'journals', journalId, 'visitedPlaces', 'plc-sivas-ugurlama');
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().city === 'Sivas') {
        await updateDoc(ref, {
          name: 'Sivas Merkez · Askerlik Yolculuğu',
          city: 'Merkez, Sivas',
          updatedAt: serverTimestamp(),
        });
      }
      newlySynced.push('plc-sivas-ugurlama-merkez-v1');
    } catch {
      // Non-fatal
    }
  }

  const eliniVerSong = STARTER_DATASET.songs.find((s) => s.id === 'sng-elini-ver');
  if (eliniVerSong && !syncedIds.has(eliniVerSong.id)) {
    try {
      const ref = doc(db, 'journals', journalId, 'songs', eliniVerSong.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, makeSongPayload(uid, eliniVerSong, true));
      }
      newlySynced.push(eliniVerSong.id);
    } catch {
      // Non-fatal
    }
  }

  if (newlySynced.length > 0) {
    try {
      newlySynced.forEach((id) => syncedIds.add(id));
      localStorage.setItem(storageKey, JSON.stringify(Array.from(syncedIds)));
    } catch {
      // Ignore storage restrictions
    }
  }
}

export async function findOrCreateJournalForUser(
  user: User,
  localDataset: JournalDataset,
  invitedJournalId?: string | null
): Promise<JournalMeta> {
  const email = (user.email || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Google hesabınızda doğrulanmış bir e-posta adresi bulunamadı.');
  }

  const cachedMeta = loadCachedJournalMeta(user.uid);
  if (typeof navigator !== 'undefined' && !navigator.onLine && cachedMeta) {
    return cachedMeta;
  }

  // 1. Check explicit invite journal ID in URL if provided
  if (invitedJournalId && VALID_ID_RE.test(invitedJournalId)) {
    const invitePath = `journals/${invitedJournalId}`;
    try {
      const inviteSnap = await getDoc(doc(db, 'journals', invitedJournalId));
      if (inviteSnap.exists()) {
        const d = inviteSnap.data();
        if (d.partnerEmail?.toLowerCase() === email && !d.partnerId && d.ownerId !== user.uid) {
          await updateDoc(doc(db, 'journals', invitedJournalId), {
            partnerId: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
        const meta: JournalMeta = {
          journalId: inviteSnap.id,
          ownerId: String(d.ownerId || ''),
          ownerEmail: String(d.ownerEmail || ''),
          partnerId: d.partnerId ? String(d.partnerId) : d.ownerId !== user.uid ? user.uid : '',
          partnerEmail: String(d.partnerEmail || ''),
          partnerCanEdit: Boolean(d.partnerCanEdit),
          editRequestedAt: String(d.editRequestedAt || ''),
          editRequestNote: String(d.editRequestNote || ''),
        };
        saveCachedJournalMeta(user.uid, meta);
        return meta;
      }
    } catch {
      // Fall back to standard queries below
      void invitePath;
    }
  }

  // 2. Check if user already owns a journal
  try {
    const ownerSnap = await getDocs(
      query(collection(db, 'journals'), where('ownerId', '==', user.uid), limit(5))
    );
    if (!ownerSnap.empty) {
      const found = ownerSnap.docs[0];
      const d = found.data();
      const needsPermissionSchemaBackfill =
        typeof d.partnerCanEdit !== 'boolean' ||
        typeof d.editRequestedAt !== 'string' ||
        typeof d.editRequestNote !== 'string';

      if (needsPermissionSchemaBackfill) {
        try {
          await updateDoc(doc(db, 'journals', found.id), {
            partnerCanEdit: Boolean(d.partnerCanEdit),
            editRequestedAt: typeof d.editRequestedAt === 'string' ? d.editRequestedAt.slice(0, 40) : '',
            editRequestNote: typeof d.editRequestNote === 'string' ? d.editRequestNote.slice(0, 200) : '',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Non-fatal; next owner write will carry required fields
        }
      }

      void ensureCuratedCloudItems(found.id, user.uid);

      const meta: JournalMeta = {
        journalId: found.id,
        ownerId: String(d.ownerId || ''),
        ownerEmail: String(d.ownerEmail || ''),
        partnerId: String(d.partnerId || ''),
        partnerEmail: String(d.partnerEmail || ''),
        partnerCanEdit: Boolean(d.partnerCanEdit),
        editRequestedAt: typeof d.editRequestedAt === 'string' ? d.editRequestedAt : '',
        editRequestNote: typeof d.editRequestNote === 'string' ? d.editRequestNote : '',
      };
      saveCachedJournalMeta(user.uid, meta);
      return meta;
    }
  } catch (error) {
    if (isOfflineNetworkError(error) && cachedMeta) {
      return cachedMeta;
    }
    handleFirestoreError(error, OperationType.LIST, 'journals');
  }

  // 3. Check if user is linked as partnerId
  try {
    const partnerIdSnap = await getDocs(
      query(collection(db, 'journals'), where('partnerId', '==', user.uid), limit(5))
    );
    if (!partnerIdSnap.empty) {
      const found = partnerIdSnap.docs[0];
      const d = found.data();
      const meta: JournalMeta = {
        journalId: found.id,
        ownerId: String(d.ownerId || ''),
        ownerEmail: String(d.ownerEmail || ''),
        partnerId: String(d.partnerId || ''),
        partnerEmail: String(d.partnerEmail || ''),
        partnerCanEdit: Boolean(d.partnerCanEdit),
        editRequestedAt: String(d.editRequestedAt || ''),
        editRequestNote: String(d.editRequestNote || ''),
      };
      saveCachedJournalMeta(user.uid, meta);
      return meta;
    }
  } catch (error) {
    if (isOfflineNetworkError(error) && cachedMeta) {
      return cachedMeta;
    }
    handleFirestoreError(error, OperationType.LIST, 'journals');
  }

  // 4. Check if user is invited via partnerEmail
  try {
    const partnerEmailSnap = await getDocs(
      query(collection(db, 'journals'), where('partnerEmail', '==', email), limit(5))
    );
    if (!partnerEmailSnap.empty) {
      const found = partnerEmailSnap.docs[0];
      const d = found.data();
      if (!d.partnerId) {
        try {
          await updateDoc(doc(db, 'journals', found.id), {
            partnerId: user.uid,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `journals/${found.id}`);
        }
      }
      const meta: JournalMeta = {
        journalId: found.id,
        ownerId: String(d.ownerId || ''),
        ownerEmail: String(d.ownerEmail || ''),
        partnerId: user.uid,
        partnerEmail: String(d.partnerEmail || ''),
        partnerCanEdit: Boolean(d.partnerCanEdit),
        editRequestedAt: String(d.editRequestedAt || ''),
        editRequestNote: String(d.editRequestNote || ''),
      };
      saveCachedJournalMeta(user.uid, meta);
      return meta;
    }
  } catch (error) {
    if (isOfflineNetworkError(error) && cachedMeta) {
      return cachedMeta;
    }
    handleFirestoreError(error, OperationType.LIST, 'journals');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Çevrimdışı mod — veriler cihaz önbelleğinden görüntüleniyor.');
  }

  // 5. Create brand-new shared journal owned by this user and seed local data
  const newJournalId = sanitizeId(`journal-${user.uid.slice(0, 16)}`, 'journal');
  const journalRef = doc(db, 'journals', newJournalId);
  try {
    await setDoc(journalRef, {
      ownerId: user.uid,
      ownerEmail: email,
      partnerId: '',
      partnerEmail: '',
      partnerCanEdit: false,
      editRequestedAt: '',
      editRequestNote: '',
      profile: serializeProfile(localDataset.profile),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `journals/${newJournalId}`);
  }

  await seedDatasetIntoJournal(newJournalId, user.uid, localDataset);

  const createdMeta: JournalMeta = {
    journalId: newJournalId,
    ownerId: user.uid,
    ownerEmail: email,
    partnerId: '',
    partnerEmail: '',
    partnerCanEdit: false,
    editRequestedAt: '',
    editRequestNote: '',
  };
  saveCachedJournalMeta(user.uid, createdMeta);
  return createdMeta;
}

export function subscribeToJournal(
  journalId: string,
  onMeta: (meta: JournalMeta) => void,
  onDatasetPatch: (patch: Partial<JournalDataset>) => void
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'journals', journalId),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        onMeta({
          journalId: snap.id,
          ownerId: String(d.ownerId || ''),
          ownerEmail: String(d.ownerEmail || ''),
          partnerId: String(d.partnerId || ''),
          partnerEmail: String(d.partnerEmail || ''),
          partnerCanEdit: Boolean(d.partnerCanEdit),
          editRequestedAt: String(d.editRequestedAt || ''),
          editRequestNote: String(d.editRequestNote || ''),
        });
        onDatasetPatch({
          profile: deserializeProfile(d.profile as Record<string, unknown> | undefined),
        });
      },
      (error) => {
        if (!isOfflineNetworkError(error)) {
          handleFirestoreError(error, OperationType.GET, `journals/${journalId}`);
        }
      }
    )
  );

  const sub = <T,>(
    subName: string,
    key: keyof JournalDataset,
    mapDoc: (id: string, d: Record<string, unknown>) => T
  ) => {
    const path = `journals/${journalId}/${subName}`;
    const q = query(collection(db, 'journals', journalId, subName), limit(150));
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          if (snap.metadata.fromCache && snap.empty) return;
          const items = snap.docs.map((docSnap) => mapDoc(docSnap.id, docSnap.data()));
          onDatasetPatch({ [key]: items } as Partial<JournalDataset>);
        },
        (error) => {
          if (!isOfflineNetworkError(error)) {
            handleFirestoreError(error, OperationType.LIST, path);
          }
        }
      )
    );
  };

  sub<MemoryEntry>('memories', 'memories', (id, d) => ({
    id,
    title: String(d.title || ''),
    date: String(d.date || getTodayIsoLocal()),
    location: String(d.location || ''),
    category: (d.category as MemoryEntry['category']) || 'Günlük Anlar',
    story: String(d.story || ''),
    imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
    isFavorite: Boolean(d.isFavorite),
    createdAt: timestampToIsoString(d.createdAt, String(d.recordedAt || new Date().toISOString())),
  }));

  sub<TimeCapsule>('capsules', 'capsules', (id, d) => ({
    id,
    title: String(d.title || ''),
    author: String(d.author || ''),
    recipient: String(d.recipient || ''),
    unlockDate: String(d.unlockDate || getTodayIsoLocal()),
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
    message: String(d.message || ''),
    hint: typeof d.hint === 'string' && d.hint ? d.hint : undefined,
    imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
    isOpened: Boolean(d.isOpened),
  }));

  sub<Milestone>('milestones', 'milestones', (id, d) => ({
    id,
    title: String(d.title || ''),
    date: String(d.date || getTodayIsoLocal()),
    note: String(d.note || ''),
    recurringYearly: Boolean(d.recurringYearly),
  }));

  sub<BucketItem>('bucketList', 'bucketList', (id, d) => ({
    id,
    title: String(d.title || ''),
    category: (d.category as BucketItem['category']) || 'Buluşma Fikirleri',
    note: typeof d.note === 'string' && d.note ? d.note : undefined,
    completed: Boolean(d.completed),
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<LoveNote>('loveNotes', 'loveNotes', (id, d) => ({
    id,
    text: String(d.text || ''),
    author: String(d.author || ''),
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<CouponItem>('coupons', 'coupons', (id, d) => ({
    id,
    title: String(d.title || ''),
    description: String(d.description || ''),
    issuer: String(d.issuer || ''),
    isUsed: Boolean(d.isUsed),
    usedAt: typeof d.usedAt === 'string' && d.usedAt ? d.usedAt : undefined,
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<SongItem>('songs', 'songs', (id, d) => ({
    id,
    title: String(d.title || ''),
    artist: String(d.artist || ''),
    note: String(d.note || ''),
    url: typeof d.url === 'string' && d.url ? d.url : undefined,
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<DictionaryTerm>('dictionary', 'dictionary', (id, d) => ({
    id,
    term: String(d.term || ''),
    meaning: String(d.meaning || ''),
    example: typeof d.example === 'string' && d.example ? d.example : undefined,
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<QuizQuestion>('quizQuestions', 'quizQuestions', (id, d) => ({
    id,
    question: String(d.question || ''),
    options: Array.isArray(d.options) ? d.options.map(String) : [],
    correctIndex: typeof d.correctIndex === 'number' ? d.correctIndex : 0,
    explanation: String(d.explanation || ''),
  }));

  sub<VisitedPlace>('visitedPlaces', 'visitedPlaces', (id, d) => ({
    id,
    name: String(d.name || ''),
    city: String(d.city || ''),
    country: String(d.country || ''),
    lat: typeof d.lat === 'number' ? d.lat : 0,
    lng: typeof d.lng === 'number' ? d.lng : 0,
    placeId: typeof d.placeId === 'string' && d.placeId ? d.placeId : undefined,
    visitDate: String(d.visitDate || getTodayIsoLocal()),
    note: typeof d.note === 'string' && d.note ? d.note : undefined,
    category: (d.category as VisitedPlace['category']) || 'Şehir',
    createdAt: timestampToIsoString(d.createdAt, new Date().toISOString()),
  }));

  return () => {
    unsubs.forEach((u) => u());
  };
}

// --- CRUD Helpers ---
export async function updateJournalProfileDoc(journalId: string, profile: CoupleProfile) {
  const path = `journals/${journalId}`;
  try {
    await updateDoc(doc(db, 'journals', journalId), {
      profile: serializeProfile(profile),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePartnerInviteEmailDoc(journalId: string, partnerEmail: string) {
  const path = `journals/${journalId}`;
  const cleanEmail = partnerEmail.trim().toLowerCase().slice(0, 160);
  try {
    await updateDoc(doc(db, 'journals', journalId), {
      partnerEmail: cleanEmail,
      partnerId: '',
      partnerCanEdit: false,
      editRequestedAt: '',
      editRequestNote: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function requestEditPermissionDoc(journalId: string, note = '') {
  const path = `journals/${journalId}`;
  try {
    await updateDoc(doc(db, 'journals', journalId), {
      editRequestedAt: new Date().toISOString().slice(0, 40),
      editRequestNote: note.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPartnerEditPermissionDoc(journalId: string, canEdit: boolean) {
  const path = `journals/${journalId}`;
  try {
    await updateDoc(doc(db, 'journals', journalId), {
      partnerCanEdit: canEdit,
      editRequestedAt: '',
      editRequestNote: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMemoryDoc(journalId: string, uid: string, item: MemoryEntry) {
  const id = sanitizeId(item.id, 'mem');
  const path = `journals/${journalId}/memories/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'memories', id), makeMemoryPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMemoryDoc(
  journalId: string,
  id: string,
  data: Omit<MemoryEntry, 'id' | 'createdAt'>
) {
  const path = `journals/${journalId}/memories/${id}`;
  try {
    await updateDoc(doc(db, 'journals', journalId, 'memories', id), {
      title: data.title.slice(0, 160),
      date: toIsoDate(data.date),
      location: (data.location || '').slice(0, 140),
      category: data.category,
      story: data.story.slice(0, 4000),
      imageUrl: typeof data.imageUrl === 'string' && data.imageUrl.length <= 440_000 ? data.imageUrl : '',
      isFavorite: Boolean(data.isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemoryFavoriteDoc(journalId: string, id: string, nextVal: boolean) {
  const path = `journals/${journalId}/memories/${id}`;
  try {
    await updateDoc(doc(db, 'journals', journalId, 'memories', id), {
      isFavorite: nextVal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubDoc(journalId: string, sub: string, id: string) {
  const path = `journals/${journalId}/${sub}/${id}`;
  try {
    await deleteDoc(doc(db, 'journals', journalId, sub, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCapsuleDoc(journalId: string, uid: string, item: TimeCapsule) {
  const id = sanitizeId(item.id, 'cap');
  const path = `journals/${journalId}/capsules/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'capsules', id), makeCapsulePayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function openCapsuleDoc(journalId: string, id: string) {
  const path = `journals/${journalId}/capsules/${id}`;
  try {
    await updateDoc(doc(db, 'journals', journalId, 'capsules', id), {
      isOpened: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMilestoneDoc(journalId: string, uid: string, item: Milestone) {
  const id = sanitizeId(item.id, 'mil');
  const path = `journals/${journalId}/milestones/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'milestones', id), makeMilestonePayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createBucketDoc(journalId: string, uid: string, item: BucketItem) {
  const id = sanitizeId(item.id, 'buc');
  const path = `journals/${journalId}/bucketList/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'bucketList', id), makeBucketPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleBucketDoc(journalId: string, id: string, completed: boolean) {
  const path = `journals/${journalId}/bucketList/${id}`;
  try {
    await updateDoc(doc(db, 'journals', journalId, 'bucketList', id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createLoveNoteDoc(journalId: string, uid: string, item: LoveNote) {
  const id = sanitizeId(item.id, 'not');
  const path = `journals/${journalId}/loveNotes/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'loveNotes', id), makeLoveNotePayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createCouponDoc(journalId: string, uid: string, item: CouponItem) {
  const id = sanitizeId(item.id, 'cup');
  const path = `journals/${journalId}/coupons/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'coupons', id), makeCouponPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCouponDoc(
  journalId: string,
  id: string,
  isUsed: boolean,
  usedAt?: string
) {
  const path = `journals/${journalId}/coupons/${id}`;
  try {
    await updateDoc(doc(db, 'journals', journalId, 'coupons', id), {
      isUsed,
      usedAt: isUsed ? usedAt || getTodayIsoLocal() : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSongDoc(journalId: string, uid: string, item: SongItem) {
  const id = sanitizeId(item.id, 'sng');
  const path = `journals/${journalId}/songs/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'songs', id), makeSongPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createDictionaryTermDoc(journalId: string, uid: string, item: DictionaryTerm) {
  const id = sanitizeId(item.id, 'dic');
  const path = `journals/${journalId}/dictionary/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'dictionary', id), makeDictionaryPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createQuizQuestionDoc(journalId: string, uid: string, item: QuizQuestion) {
  const id = sanitizeId(item.id, 'q');
  const path = `journals/${journalId}/quizQuestions/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'quizQuestions', id), makeQuizPayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createVisitedPlaceDoc(journalId: string, uid: string, item: VisitedPlace) {
  const id = sanitizeId(item.id, 'plc');
  const path = `journals/${journalId}/visitedPlaces/${id}`;
  try {
    await setDoc(doc(db, 'journals', journalId, 'visitedPlaces', id), makeVisitedPlacePayload(uid, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function importDatasetToCloud(journalId: string, uid: string, dataset: JournalDataset) {
  await updateJournalProfileDoc(journalId, dataset.profile);
  await seedDatasetIntoJournal(journalId, uid, dataset);
}
