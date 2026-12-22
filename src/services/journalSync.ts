import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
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
import {
  isRemovedCityStoryText,
  REMOVED_STARTER_MEMORY_IDS,
  STARTER_DATASET,
} from '../data/starterData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BucketItem,
  CoupleProfile,
  CouponItem,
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
} from '../types';
import { getTodayIsoLocal } from '../utils/date';
import { sha256Hex } from '../utils/hash';

export const OWNER_EMAIL = 'demirokbedir@gmail.com';

export function isOwnerUser(user: User | null | undefined): boolean {
  return Boolean(user && user.email && user.email.trim().toLowerCase() === OWNER_EMAIL);
}

export interface JournalMeta {
  journalId: string;
  ownerId: string;
  isPublic: boolean;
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

function serializePrivateProfile(profile: CoupleProfile) {
  const safeImage =
    typeof profile.coverImageUrl === 'string' && profile.coverImageUrl.length <= 440_000
      ? profile.coverImageUrl
      : '';
  const cleanPin =
    profile.pinCode && profile.pinCode.length >= 4 ? profile.pinCode.slice(0, 8) : '1001';
  return {
    partnerOneName: (profile.partnerOneName || 'Birgül').slice(0, 40),
    partnerTwoName: (profile.partnerTwoName || 'Bedir').slice(0, 40),
    journalTitle: (profile.journalTitle || 'Birgül & Bedir').slice(0, 80),
    startDate: toIsoDate(profile.startDate),
    coverQuote: (profile.coverQuote || '').slice(0, 300),
    subtitle: (profile.subtitle || '').slice(0, 400),
    coverImageUrl: safeImage,
    pinEnabled: Boolean(profile.pinEnabled),
    pinCode: profile.pinEnabled ? cleanPin : (profile.pinCode || '').slice(0, 8),
    pinHint: (profile.pinHint || '').slice(0, 120),
  };
}

function serializePublicProfile(profile: CoupleProfile) {
  const safeImage =
    typeof profile.coverImageUrl === 'string' && profile.coverImageUrl.length <= 440_000
      ? profile.coverImageUrl
      : '';
  const cleanPin =
    profile.pinCode && profile.pinCode.length >= 4 ? profile.pinCode.slice(0, 8) : '1001';
  const pinHash =
    profile.pinCode && profile.pinCode.length >= 4
      ? sha256Hex(cleanPin)
      : profile.pinHash || sha256Hex('1001');
  return {
    partnerOneName: (profile.partnerOneName || 'Birgül').slice(0, 40),
    partnerTwoName: (profile.partnerTwoName || 'Bedir').slice(0, 40),
    journalTitle: (profile.journalTitle || 'Birgül & Bedir').slice(0, 80),
    startDate: toIsoDate(profile.startDate),
    coverQuote: (profile.coverQuote || '').slice(0, 300),
    subtitle: (profile.subtitle || '').slice(0, 400),
    coverImageUrl: safeImage,
    pinEnabled: Boolean(profile.pinEnabled),
    pinHash: pinHash.slice(0, 64),
    pinHint: (profile.pinHint || '').slice(0, 120),
  };
}

function deserializePublicProfile(raw: Record<string, unknown> | undefined): CoupleProfile {
  const base = STARTER_DATASET.profile;
  if (!raw) return base;
  const rawPinCode =
    typeof raw.pinCode === 'string' && raw.pinCode.length >= 4 ? raw.pinCode : '';
  const rawPinHash =
    typeof raw.pinHash === 'string' && raw.pinHash.length > 0
      ? raw.pinHash
      : rawPinCode
      ? sha256Hex(rawPinCode)
      : base.pinHash;

  return {
    partnerOneName:
      typeof raw.partnerOneName === 'string' && raw.partnerOneName
        ? raw.partnerOneName
        : base.partnerOneName,
    partnerTwoName:
      typeof raw.partnerTwoName === 'string' && raw.partnerTwoName
        ? raw.partnerTwoName
        : base.partnerTwoName,
    journalTitle:
      typeof raw.journalTitle === 'string' && raw.journalTitle
        ? raw.journalTitle
        : base.journalTitle,
    startDate: typeof raw.startDate === 'string' && raw.startDate ? raw.startDate : base.startDate,
    coverQuote: typeof raw.coverQuote === 'string' ? raw.coverQuote : base.coverQuote,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : base.subtitle,
    coverImageUrl:
      typeof raw.coverImageUrl === 'string' && raw.coverImageUrl.length > 0
        ? raw.coverImageUrl
        : undefined,
    pinEnabled: typeof raw.pinEnabled === 'boolean' ? raw.pinEnabled : base.pinEnabled,
    pinCode: rawPinCode,
    pinHash: rawPinHash,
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
    imageUrl:
      typeof item.imageUrl === 'string' && item.imageUrl.length <= 440_000 ? item.imageUrl : '',
    imageUrls: (item.imageUrls || []).filter(
      (imageUrl) => typeof imageUrl === 'string' && imageUrl.length <= 440_000
    ),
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
    imageUrl:
      typeof item.imageUrl === 'string' && item.imageUrl.length <= 440_000 ? item.imageUrl : '',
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

function makeWeddingTaskPayload(uid: string, item: WeddingTask, isCreate: boolean) {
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

async function seedDatasetIntoPublicJournal(
  journalId: string,
  uid: string,
  dataset: JournalDataset
) {
  const ops: { ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [];

  for (const m of dataset.memories) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'memories', sanitizeId(m.id, 'mem')),
      data: makeMemoryPayload(uid, m, true),
    });
  }
  for (const c of dataset.capsules) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'capsules', sanitizeId(c.id, 'cap')),
      data: makeCapsulePayload(uid, c, true),
    });
  }
  for (const mil of dataset.milestones) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'milestones', sanitizeId(mil.id, 'mil')),
      data: makeMilestonePayload(uid, mil, true),
    });
  }
  for (const b of dataset.bucketList) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'bucketList', sanitizeId(b.id, 'buc')),
      data: makeBucketPayload(uid, b, true),
    });
  }
  for (const w of dataset.weddingTasks) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'weddingTasks', sanitizeId(w.id, 'wed')),
      data: makeWeddingTaskPayload(uid, w, true),
    });
  }
  for (const n of dataset.loveNotes) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'loveNotes', sanitizeId(n.id, 'not')),
      data: makeLoveNotePayload(uid, n, true),
    });
  }
  for (const cp of dataset.coupons) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'coupons', sanitizeId(cp.id, 'cup')),
      data: makeCouponPayload(uid, cp, true),
    });
  }
  for (const s of dataset.songs) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'songs', sanitizeId(s.id, 'sng')),
      data: makeSongPayload(uid, s, true),
    });
  }
  for (const d of dataset.dictionary) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'dictionary', sanitizeId(d.id, 'dic')),
      data: makeDictionaryPayload(uid, d, true),
    });
  }
  for (const p of dataset.visitedPlaces) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'visitedPlaces', sanitizeId(p.id, 'plc')),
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
      handleFirestoreError(error, OperationType.WRITE, `publicJournals/${journalId}`);
    }
  }
}

const CLOUD_META_CACHE_PREFIX = 'bizim_defter_cloud_meta_v2_';

function saveCachedJournalMeta(key: string, meta: JournalMeta): void {
  try {
    localStorage.setItem(`${CLOUD_META_CACHE_PREFIX}${key}`, JSON.stringify(meta));
  } catch {
    // Ignore storage issues
  }
}

function loadCachedJournalMeta(key: string): JournalMeta | null {
  try {
    const raw = localStorage.getItem(`${CLOUD_META_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JournalMeta>;
    if (parsed && typeof parsed.journalId === 'string' && parsed.journalId.length > 0) {
      return {
        journalId: parsed.journalId,
        ownerId: String(parsed.ownerId || ''),
        isPublic: parsed.isPublic !== false,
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

async function migrateLegacyJournalToPublic(
  journalId: string,
  uid: string,
  legacyProfileRaw: Record<string, unknown> | undefined,
  fallbackDataset: JournalDataset
) {
  const profile = deserializePublicProfile(legacyProfileRaw);
  if (!profile.pinCode) {
    profile.pinCode = fallbackDataset.profile.pinCode || '1001';
  }

  await setDoc(doc(db, 'publicJournals', journalId), {
    ownerId: uid,
    isPublic: true,
    profile: serializePublicProfile(profile),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const subNames = [
    'memories',
    'capsules',
    'milestones',
    'bucketList',
    'loveNotes',
    'coupons',
    'songs',
    'dictionary',
    'visitedPlaces',
  ];

  const ops: { ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [];

  for (const sub of subNames) {
    try {
      const snap = await getDocs(query(collection(db, 'journals', journalId, sub), limit(150)));
      for (const docSnap of snap.docs) {
        if (sub === 'bucketList' && (docSnap.id === 'buc-3' || docSnap.id === 'buc-4')) {
          continue;
        }
        if (sub === 'memories' && REMOVED_STARTER_MEMORY_IDS.has(docSnap.id)) {
          continue;
        }
        const d = docSnap.data();
        if (sub === 'memories') {
          const rawTitle = String(d.title || '');
          const rawStory = String(d.story || '');
          const cleanTitle =
            docSnap.id === 'mem-behrampasa-otel-sivas' && rawTitle.includes('Helal Kazanç')
              ? 'Behrampaşa Otel · Akşam Yemeğimiz'
              : rawTitle;
          const cleanStory =
            docSnap.id === 'mem-behrampasa-otel-sivas' && rawStory.includes('helal kazancımdan')
              ? 'Sivas Behrampaşa Otel’de baş başa yediğimiz o güzel akşam yemeği. Onu çok seviyorum; karşımda oturup iştahla yediğini görmek beni çok mutlu ediyor.'
              : rawStory;
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeMemoryPayload(
              uid,
              {
                id: docSnap.id,
                title: cleanTitle,
                date: String(d.date || getTodayIsoLocal()),
                location: String(d.location || ''),
                category: (d.category as MemoryEntry['category']) || 'Günlük Anlar',
                story: cleanStory,
                imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
                imageUrls: Array.isArray(d.imageUrls)
                  ? d.imageUrls.filter((imageUrl): imageUrl is string => typeof imageUrl === 'string')
                  : undefined,
                isFavorite: Boolean(d.isFavorite),
                createdAt: String(d.recordedAt || new Date().toISOString()),
              },
              true
            ),
          });
        } else if (sub === 'capsules') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeCapsulePayload(
              uid,
              {
                id: docSnap.id,
                title: String(d.title || ''),
                author: String(d.author || ''),
                recipient: String(d.recipient || ''),
                unlockDate: String(d.unlockDate || getTodayIsoLocal()),
                createdAt: String(d.recordedDate || getTodayIsoLocal()),
                message: String(d.message || ''),
                hint: typeof d.hint === 'string' && d.hint ? d.hint : undefined,
                imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
                isOpened: true,
              },
              true
            ),
          });
        } else if (sub === 'milestones') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeMilestonePayload(
              uid,
              {
                id: docSnap.id,
                title: String(d.title || ''),
                date: String(d.date || getTodayIsoLocal()),
                note: String(d.note || ''),
                recurringYearly: Boolean(d.recurringYearly),
              },
              true
            ),
          });
        } else if (sub === 'bucketList') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeBucketPayload(
              uid,
              {
                id: docSnap.id,
                title: String(d.title || ''),
                category: (d.category as BucketItem['category']) || 'Buluşma Fikirleri',
                note: typeof d.note === 'string' && d.note ? d.note : undefined,
                completed: Boolean(d.completed),
                createdAt: String(d.recordedDate || getTodayIsoLocal()),
              },
              true
            ),
          });
        } else if (sub === 'loveNotes') {
          const txt = String(d.text || '');
          const isOldMavis = docSnap.id === 'not-1' && txt.includes('Maviş');
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeLoveNotePayload(
              uid,
              isOldMavis
                ? STARTER_DATASET.loveNotes[0]
                : {
                    id: docSnap.id,
                    text: txt,
                    author: String(d.author || ''),
                    createdAt: String(d.recordedDate || getTodayIsoLocal()),
                  },
              true
            ),
          });
        } else if (sub === 'coupons') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeCouponPayload(
              uid,
              {
                id: docSnap.id,
                title: String(d.title || ''),
                description: String(d.description || ''),
                issuer: String(d.issuer || ''),
                isUsed: Boolean(d.isUsed),
                usedAt: typeof d.usedAt === 'string' && d.usedAt ? d.usedAt : undefined,
                createdAt: String(d.recordedDate || getTodayIsoLocal()),
              },
              true
            ),
          });
        } else if (sub === 'songs') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeSongPayload(
              uid,
              {
                id: docSnap.id,
                title: String(d.title || ''),
                artist: String(d.artist || ''),
                note: String(d.note || ''),
                url: typeof d.url === 'string' && d.url ? d.url : undefined,
                createdAt: String(d.recordedDate || getTodayIsoLocal()),
              },
              true
            ),
          });
        } else if (sub === 'dictionary') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeDictionaryPayload(
              uid,
              {
                id: docSnap.id,
                term: String(d.term || ''),
                meaning: String(d.meaning || ''),
                example: typeof d.example === 'string' && d.example ? d.example : undefined,
                createdAt: String(d.recordedDate || getTodayIsoLocal()),
              },
              true
            ),
          });
        } else if (sub === 'visitedPlaces') {
          ops.push({
            ref: doc(db, 'publicJournals', journalId, sub, docSnap.id),
            data: makeVisitedPlacePayload(
              uid,
              {
                id: docSnap.id,
                name: String(d.name || ''),
                city: String(d.city || ''),
                country: String(d.country || ''),
                lat: typeof d.lat === 'number' ? d.lat : 0,
                lng: typeof d.lng === 'number' ? d.lng : 0,
                placeId: typeof d.placeId === 'string' && d.placeId ? d.placeId : undefined,
                visitDate: String(d.visitDate || getTodayIsoLocal()),
                note: typeof d.note === 'string' && d.note ? d.note : undefined,
                category: (d.category as VisitedPlace['category']) || 'Şehir',
                createdAt: new Date().toISOString(),
              },
              true
            ),
          });
        }
      }
    } catch {
      // Non-fatal per subcollection
    }
  }

  for (const w of fallbackDataset.weddingTasks) {
    ops.push({
      ref: doc(db, 'publicJournals', journalId, 'weddingTasks', sanitizeId(w.id, 'wed')),
      data: makeWeddingTaskPayload(uid, w, true),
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
      handleFirestoreError(error, OperationType.WRITE, `publicJournals/${journalId}`);
    }
  }
}

async function ensureCuratedPublicItems(journalId: string, uid: string) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const storageKey = `bizim_defter_public_curated_v2_${journalId}`;
  let syncedIds = new Set<string>();
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) syncedIds = new Set(JSON.parse(raw) as string[]);
  } catch {
    syncedIds = new Set();
  }

  const newlySynced: string[] = [];

  if (!syncedIds.has('removed-buc-3-4')) {
    for (const oldBuc of ['buc-3', 'buc-4']) {
      try {
        await deleteDoc(doc(db, 'publicJournals', journalId, 'bucketList', oldBuc));
      } catch {
        // Ignore if not present
      }
    }
    newlySynced.push('removed-buc-3-4');
  }

  for (const buc of STARTER_DATASET.bucketList) {
    if (!syncedIds.has(buc.id)) {
      try {
        const ref = doc(db, 'publicJournals', journalId, 'bucketList', buc.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, makeBucketPayload(uid, buc, true));
        }
        newlySynced.push(buc.id);
      } catch {
        // Non-fatal
      }
    }
  }

  for (const note of STARTER_DATASET.loveNotes) {
    if (!syncedIds.has(`tarcin-${note.id}`)) {
      try {
        const ref = doc(db, 'publicJournals', journalId, 'loveNotes', note.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, makeLoveNotePayload(uid, note, true));
        } else if (note.id === 'not-1' && String(snap.data().text || '').includes('Maviş')) {
          await updateDoc(ref, {
            text: note.text,
            author: note.author,
            updatedAt: serverTimestamp(),
          });
        }
        newlySynced.push(`tarcin-${note.id}`);
      } catch {
        // Non-fatal
      }
    }
  }

  for (const task of STARTER_DATASET.weddingTasks) {
    if (!syncedIds.has(task.id)) {
      try {
        const ref = doc(db, 'publicJournals', journalId, 'weddingTasks', task.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, makeWeddingTaskPayload(uid, task, true));
        }
        newlySynced.push(task.id);
      } catch {
        // Non-fatal
      }
    }
  }

  if (!syncedIds.has('cleaned-behrampasa-story')) {
    try {
      const memRef = doc(db, 'publicJournals', journalId, 'memories', 'mem-behrampasa-otel-sivas');
      const snap = await getDoc(memRef);
      if (snap.exists()) {
        const d = snap.data();
        const curStory = String(d.story || '');
        const curTitle = String(d.title || '');
        if (curStory.includes('helal kazancımdan') || curTitle.includes('Helal Kazanç')) {
          await updateDoc(memRef, {
            title: 'Behrampaşa Otel · Akşam Yemeğimiz',
            story:
              'Sivas Behrampaşa Otel’de baş başa yediğimiz o güzel akşam yemeği. Onu çok seviyorum; karşımda oturup iştahla yediğini görmek beni çok mutlu ediyor.',
            updatedAt: serverTimestamp(),
          });
        }
      }
      newlySynced.push('cleaned-behrampasa-story');
    } catch {
      // Non-fatal
    }
  }

  if (newlySynced.length > 0) {
    try {
      newlySynced.forEach((id) => syncedIds.add(id));
      localStorage.setItem(storageKey, JSON.stringify(Array.from(syncedIds)));
    } catch {
      // Ignore storage issues
    }
  }
}

export async function findPublishedJournal(
  preferredJournalId?: string | null
): Promise<JournalMeta | null> {
  const cachedPublic = loadCachedJournalMeta('public_default');
  if (typeof navigator !== 'undefined' && !navigator.onLine && cachedPublic) {
    return cachedPublic;
  }

  if (preferredJournalId && VALID_ID_RE.test(preferredJournalId)) {
    try {
      const snap = await getDoc(doc(db, 'publicJournals', preferredJournalId));
      if (snap.exists() && snap.data().isPublic === true) {
        const meta: JournalMeta = {
          journalId: snap.id,
          ownerId: String(snap.data().ownerId || ''),
          isPublic: true,
        };
        saveCachedJournalMeta('public_default', meta);
        return meta;
      }
    } catch {
      // Fall back to public list query
    }
  }

  try {
    const pubSnap = await getDocs(
      query(collection(db, 'publicJournals'), where('isPublic', '==', true), limit(1))
    );
    if (!pubSnap.empty) {
      const found = pubSnap.docs[0];
      const meta: JournalMeta = {
        journalId: found.id,
        ownerId: String(found.data().ownerId || ''),
        isPublic: true,
      };
      saveCachedJournalMeta('public_default', meta);
      return meta;
    }
    return null;
  } catch (error) {
    if (isOfflineNetworkError(error) && cachedPublic) {
      return cachedPublic;
    }
    return null;
  }
}

export async function findOrCreateJournalForOwner(
  user: User,
  localDataset: JournalDataset
): Promise<JournalMeta> {
  if (!isOwnerUser(user)) {
    throw new Error('Yalnızca defter sahibi değişiklik yapabilir.');
  }
  const email = (user.email || '').trim().toLowerCase();
  const cachedMeta = loadCachedJournalMeta(user.uid);
  if (typeof navigator !== 'undefined' && !navigator.onLine && cachedMeta) {
    return cachedMeta;
  }

  // 1. Check if owner already has a private journal
  try {
    const ownerSnap = await getDocs(
      query(collection(db, 'journals'), where('ownerId', '==', user.uid), limit(5))
    );
    if (!ownerSnap.empty) {
      const found = ownerSnap.docs[0];
      const d = found.data();
      const pubRef = doc(db, 'publicJournals', found.id);
      const pubSnap = await getDoc(pubRef);
      if (!pubSnap.exists()) {
        await migrateLegacyJournalToPublic(
          found.id,
          user.uid,
          d.profile as Record<string, unknown> | undefined,
          localDataset
        );
      }

      void ensureCuratedPublicItems(found.id, user.uid);

      const meta: JournalMeta = {
        journalId: found.id,
        ownerId: String(d.ownerId || user.uid),
        isPublic: true,
      };
      saveCachedJournalMeta(user.uid, meta);
      saveCachedJournalMeta('public_default', meta);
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

  // 2. Create brand-new private + public journal owned by Bedir and seed local data
  const newJournalId = sanitizeId(`journal-${user.uid.slice(0, 16)}`, 'journal');
  try {
    await setDoc(doc(db, 'journals', newJournalId), {
      ownerId: user.uid,
      ownerEmail: email,
      profile: serializePrivateProfile(localDataset.profile),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'publicJournals', newJournalId), {
      ownerId: user.uid,
      isPublic: true,
      profile: serializePublicProfile(localDataset.profile),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `publicJournals/${newJournalId}`);
  }

  await seedDatasetIntoPublicJournal(newJournalId, user.uid, localDataset);

  const createdMeta: JournalMeta = {
    journalId: newJournalId,
    ownerId: user.uid,
    isPublic: true,
  };
  saveCachedJournalMeta(user.uid, createdMeta);
  saveCachedJournalMeta('public_default', createdMeta);
  return createdMeta;
}

export function subscribeToPublicJournal(
  journalId: string,
  ownerPinProfile: { pinCode?: string } | null,
  onMeta: (meta: JournalMeta) => void,
  onDatasetPatch: (patch: Partial<JournalDataset>) => void
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'publicJournals', journalId),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        onMeta({
          journalId: snap.id,
          ownerId: String(d.ownerId || ''),
          isPublic: d.isPublic !== false,
        });
        const prof = deserializePublicProfile(d.profile as Record<string, unknown> | undefined);
        if (ownerPinProfile?.pinCode) {
          prof.pinCode = ownerPinProfile.pinCode;
        }
        onDatasetPatch({ profile: prof });
      },
      (error) => {
        if (!isOfflineNetworkError(error)) {
          handleFirestoreError(error, OperationType.GET, `publicJournals/${journalId}`);
        }
      }
    )
  );

  const sub = <T,>(
    subName: string,
    key: keyof JournalDataset,
    mapDoc: (id: string, d: Record<string, unknown>) => T
  ) => {
    const path = `publicJournals/${journalId}/${subName}`;
    const q = query(collection(db, 'publicJournals', journalId, subName), limit(150));
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          if (snap.metadata.fromCache && snap.empty) return;
          const items = snap.docs
            .filter((docSnap) => {
              if (REMOVED_STARTER_MEMORY_IDS.has(docSnap.id) && key === 'memories') {
                return false;
              }
              const data = docSnap.data();
              if (key === 'memories') {
                return (
                  !isRemovedCityStoryText(
                    String(data.title || ''),
                    String(data.location || ''),
                    String(data.story || '')
                  )
                );
              }
              if (key === 'visitedPlaces') {
                return !isRemovedCityStoryText(
                  String(data.name || ''),
                  String(data.city || ''),
                  String(data.country || ''),
                  String(data.note || '')
                );
              }
              if (key === 'bucketList') {
                return !isRemovedCityStoryText(
                  String(data.title || ''),
                  String(data.note || '')
                );
              }
              return true;
            })
            .map((docSnap) => mapDoc(docSnap.id, docSnap.data()));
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
    imageUrls: Array.isArray(d.imageUrls)
      ? d.imageUrls.filter((imageUrl): imageUrl is string => typeof imageUrl === 'string')
      : undefined,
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
    isOpened: true,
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
    completed: false,
    createdAt: String(d.recordedDate || getTodayIsoLocal()),
  }));

  sub<WeddingTask>('weddingTasks', 'weddingTasks', (id, d) => ({
    id,
    title: String(d.title || ''),
    category: (d.category as WeddingTask['category']) || 'Söz & Nişan',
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

export async function fetchOwnerPrivatePin(journalId: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'journals', journalId));
    if (!snap.exists()) return null;
    const p = snap.data().profile as Record<string, unknown> | undefined;
    return typeof p?.pinCode === 'string' && p.pinCode.length >= 4 ? p.pinCode : null;
  } catch {
    return null;
  }
}

// --- Owner-Only CRUD Helpers ---
export async function updateJournalProfileDoc(journalId: string, profile: CoupleProfile) {
  try {
    await updateDoc(doc(db, 'journals', journalId), {
      profile: serializePrivateProfile(profile),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Private profile update best-effort if legacy
  }
  const path = `publicJournals/${journalId}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId), {
      isPublic: true,
      profile: serializePublicProfile(profile),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMemoryDoc(journalId: string, uid: string, item: MemoryEntry) {
  const id = sanitizeId(item.id, 'mem');
  const path = `publicJournals/${journalId}/memories/${id}`;
  try {
    await setDoc(doc(db, 'publicJournals', journalId, 'memories', id), makeMemoryPayload(uid, item, true));
    return { success: true, id };
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
    return { success: false, error };
  }
}

export async function ensureMemoryDoc(
  journalId: string,
  uid: string,
  item: MemoryEntry
) {
  const path = `publicJournals/${journalId}/memories/${sanitizeId(item.id, 'mem')}`;
  try {
    const memoryRef = doc(db, 'publicJournals', journalId, 'memories', sanitizeId(item.id, 'mem'));
    const snapshot = await getDoc(memoryRef);
    if (!snapshot.exists()) {
      await setDoc(memoryRef, makeMemoryPayload(uid, item, true));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMemoryDoc(
  journalId: string,
  id: string,
  data: Omit<MemoryEntry, 'id' | 'createdAt'>
) {
  const path = `publicJournals/${journalId}/memories/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'memories', id), {
      title: data.title.slice(0, 160),
      date: toIsoDate(data.date),
      location: (data.location || '').slice(0, 140),
      category: data.category,
      story: data.story.slice(0, 4000),
      imageUrl:
        typeof data.imageUrl === 'string' && data.imageUrl.length <= 440_000 ? data.imageUrl : '',
      imageUrls: (data.imageUrls || []).filter(
        (imageUrl) => typeof imageUrl === 'string' && imageUrl.length <= 440_000
      ),
      isFavorite: Boolean(data.isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemoryFavoriteDoc(journalId: string, id: string, nextVal: boolean) {
  const path = `publicJournals/${journalId}/memories/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'memories', id), {
      isFavorite: nextVal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubDoc(journalId: string, sub: string, id: string) {
  const path = `publicJournals/${journalId}/${sub}/${id}`;
  try {
    await deleteDoc(doc(db, 'publicJournals', journalId, sub, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCapsuleDoc(journalId: string, uid: string, item: TimeCapsule) {
  const id = sanitizeId(item.id, 'cap');
  const path = `publicJournals/${journalId}/capsules/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'capsules', id),
      makeCapsulePayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function openCapsuleDoc(journalId: string, id: string) {
  const path = `publicJournals/${journalId}/capsules/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'capsules', id), {
      isOpened: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMilestoneDoc(journalId: string, uid: string, item: Milestone) {
  const id = sanitizeId(item.id, 'mil');
  const path = `publicJournals/${journalId}/milestones/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'milestones', id),
      makeMilestonePayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createBucketDoc(journalId: string, uid: string, item: BucketItem) {
  const id = sanitizeId(item.id, 'buc');
  const path = `publicJournals/${journalId}/bucketList/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'bucketList', id),
      makeBucketPayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleBucketDoc(journalId: string, id: string, completed: boolean) {
  const path = `publicJournals/${journalId}/bucketList/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'bucketList', id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetCompletedBucketItems(journalId: string): Promise<void> {
  const path = `publicJournals/${journalId}/bucketList`;
  const snapshot = await getDocs(
    query(
      collection(db, 'publicJournals', journalId, 'bucketList'),
      where('completed', '==', true),
      limit(150)
    )
  ).catch((error: unknown) => handleFirestoreError(error, OperationType.LIST, path));
  if (snapshot.empty) return;

  const batch = writeBatch(db);
  for (const item of snapshot.docs) {
    batch.update(item.ref, { completed: false, updatedAt: serverTimestamp() });
  }
  await batch.commit().catch((error: unknown) =>
    handleFirestoreError(error, OperationType.UPDATE, path)
  );
}

export async function createWeddingTaskDoc(journalId: string, uid: string, item: WeddingTask) {
  const id = sanitizeId(item.id, 'wed');
  const path = `publicJournals/${journalId}/weddingTasks/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'weddingTasks', id),
      makeWeddingTaskPayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleWeddingTaskDoc(journalId: string, id: string, completed: boolean) {
  const path = `publicJournals/${journalId}/weddingTasks/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'weddingTasks', id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWeddingTaskDoc(
  journalId: string,
  id: string,
  data: Pick<WeddingTask, 'title' | 'category' | 'note'>
) {
  const path = `publicJournals/${journalId}/weddingTasks/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'weddingTasks', id), {
      title: data.title.slice(0, 200),
      category: data.category,
      note: (data.note || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createLoveNoteDoc(journalId: string, uid: string, item: LoveNote) {
  const id = sanitizeId(item.id, 'not');
  const path = `publicJournals/${journalId}/loveNotes/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'loveNotes', id),
      makeLoveNotePayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createCouponDoc(journalId: string, uid: string, item: CouponItem) {
  const id = sanitizeId(item.id, 'cup');
  const path = `publicJournals/${journalId}/coupons/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'coupons', id),
      makeCouponPayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCouponDoc(
  journalId: string,
  id: string,
  isUsed: boolean,
  usedAt?: string
) {
  const path = `publicJournals/${journalId}/coupons/${id}`;
  try {
    await updateDoc(doc(db, 'publicJournals', journalId, 'coupons', id), {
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
  const path = `publicJournals/${journalId}/songs/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'songs', id),
      makeSongPayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createDictionaryTermDoc(
  journalId: string,
  uid: string,
  item: DictionaryTerm
) {
  const id = sanitizeId(item.id, 'dic');
  const path = `publicJournals/${journalId}/dictionary/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'dictionary', id),
      makeDictionaryPayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createVisitedPlaceDoc(journalId: string, uid: string, item: VisitedPlace) {
  const id = sanitizeId(item.id, 'plc');
  const path = `publicJournals/${journalId}/visitedPlaces/${id}`;
  try {
    await setDoc(
      doc(db, 'publicJournals', journalId, 'visitedPlaces', id),
      makeVisitedPlacePayload(uid, item, true)
    );
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function importDatasetToCloud(
  journalId: string,
  uid: string,
  dataset: JournalDataset
) {
  await updateJournalProfileDoc(journalId, dataset.profile);
  await seedDatasetIntoPublicJournal(journalId, uid, dataset);
}

// --- Anonymous Visitor Telemetry (Owner-Readable Only) ---
function detectDeviceSummary() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua);
  const isMobile = !isTablet && /Mobi|Android|iPhone|iPod/i.test(ua);
  const deviceType = isTablet ? 'Tablet' : isMobile ? 'Mobil Telefon' : 'Masaüstü / Dizüstü';

  let os = 'Bilinmiyor';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Tarayıcı';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg/i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  const screen =
    typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : '';
  const language = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }
  const referrer = typeof document !== 'undefined' ? (document.referrer || '').slice(0, 200) : '';
  const path =
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`.slice(0, 160)
      : '/';

  return { deviceType, browser, os, screen, language, timezone, referrer, path };
}

export async function recordVisitDoc(journalId: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const sessionKey = `bizim_defter_visit_logged_${journalId}`;
  try {
    if (sessionStorage.getItem(sessionKey) === '1') return;
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    // Continue if sessionStorage is blocked
  }

  const visitId = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const summary = detectDeviceSummary();
  try {
    await setDoc(doc(db, 'publicJournals', journalId, 'visits', visitId), {
      deviceType: summary.deviceType.slice(0, 40),
      browser: summary.browser.slice(0, 60),
      os: summary.os.slice(0, 60),
      screen: summary.screen.slice(0, 32),
      language: summary.language.slice(0, 32),
      timezone: summary.timezone.slice(0, 80),
      referrer: summary.referrer.slice(0, 200),
      path: summary.path.slice(0, 160),
      visitedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal silent visit log
  }
}

export async function fetchOwnerVisits(journalId: string): Promise<VisitLog[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'publicJournals', journalId, 'visits'),
        orderBy('visitedAt', 'desc'),
        limit(100)
      )
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        deviceType: String(d.deviceType || ''),
        browser: String(d.browser || ''),
        os: String(d.os || ''),
        screen: String(d.screen || ''),
        language: String(d.language || ''),
        timezone: String(d.timezone || ''),
        referrer: String(d.referrer || ''),
        path: String(d.path || ''),
        visitedAt: timestampToIsoString(d.visitedAt, ''),
      };
    });
  } catch {
    return [];
  }
}

// --- Visitor Suggestion Notes (Visitor Create-Only, Owner Read/Delete Only) ---
export async function createVisitorNoteDoc(
  journalId: string,
  payload: {
    authorName: string;
    category: VisitorNoteCategory;
    message: string;
  }
): Promise<VisitorNote> {
  const noteId = `vnote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const cleanAuthor = (payload.authorName.trim() || 'Anonim Ziyaretçi').slice(0, 80);
  const cleanMessage = payload.message.trim().slice(0, 1000);
  const path = `publicJournals/${journalId}/visitorNotes/${noteId}`;

  try {
    await setDoc(doc(db, 'publicJournals', journalId, 'visitorNotes', noteId), {
      authorName: cleanAuthor,
      category: payload.category,
      message: cleanMessage,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("ANI KAYIT HATASI:", error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: noteId,
    authorName: cleanAuthor,
    category: payload.category,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchOwnerVisitorNotes(journalId: string): Promise<VisitorNote[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'publicJournals', journalId, 'visitorNotes'),
        orderBy('createdAt', 'desc'),
        limit(100)
      )
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        authorName: String(d.authorName || 'Anonim Ziyaretçi'),
        category: (d.category as VisitorNoteCategory) || 'Öneri',
        message: String(d.message || ''),
        createdAt: timestampToIsoString(d.createdAt, ''),
      };
    });
  } catch {
    return [];
  }
}

export async function deleteVisitorNoteDoc(journalId: string, noteId: string) {
  await deleteSubDoc(journalId, 'visitorNotes', noteId);
}

export async function backfillStarterMemoriesToPublic(
  journalId: string,
  uid: string,
  memories: MemoryEntry[]
): Promise<void> {
  for (const item of memories) {
    await ensureMemoryDoc(journalId, uid, item);
  }
}
