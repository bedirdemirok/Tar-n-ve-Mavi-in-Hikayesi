export type MemoryCategory = 'İlkler' | 'Seyahat' | 'Günlük Anlar' | 'Özel Günler';

export interface MemoryEntry {
id: string;
title: string;
date: string;
location: string;
category: MemoryCategory;
story: string;
imageUrl?: string;
imageUrls?: string[];
likes?: number;
isFavorite: boolean;
createdAt: string;
}

export interface TimeCapsule {
id: string;
title: string;
author: string;
recipient: string;
unlockDate: string;
createdAt: string;
message: string;
hint?: string;
imageUrl?: string;
isOpened: boolean;
}

export interface Milestone {
id: string;
title: string;
date: string;
note: string;
recurringYearly: boolean;
}

export interface CoupleProfile {
partnerOneName: string;
partnerTwoName: string;
journalTitle: string;
startDate: string;
coverQuote: string;
subtitle: string;
coverImageUrl?: string;
pinEnabled: boolean;
pinCode: string;
pinHash?: string;
pinHint: string;
}

export type BucketCategory =
| 'Buluşma Fikirleri'
| 'Gezilecek Yerler'
| 'Film & Dizi'
| 'Ortak Hedefler';

export interface BucketItem {
id: string;
title: string;
category: BucketCategory;
note?: string;
completed: boolean;
createdAt: string;
}

export type WeddingCategory =
| 'Söz & Nişan'
| 'Nikah & Evraklar'
| 'Ev & Eşya'
| 'Düğün & Davet'
| 'Balayı & Diğer';

export interface WeddingTask {
id: string;
title: string;
category: WeddingCategory;
note?: string;
completed: boolean;
createdAt: string;
}

export interface LoveNote {
id: string;
text: string;
author: string;
createdAt: string;
}

export interface CouponItem {
id: string;
title: string;
description: string;
issuer: string;
isUsed: boolean;
usedAt?: string;
createdAt: string;
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  note: string;
  url?: string;
  createdAt: string;
}

export interface DictionaryTerm {
  id: string;
  term: string;
  meaning: string;
  example?: string;
  createdAt: string;
}

export type PlaceCategory = 'Şehir' | 'Kafe & Mekân' | 'Tatil' | 'Özel Durak';

export interface VisitedPlace {
  id: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  placeId?: string;
  visitDate: string;
  note?: string;
  category: PlaceCategory;
  createdAt: string;
}

export interface VisitLog {
  id: string;
  deviceType: string;
  browser: string;
  os: string;
  screen: string;
  language: string;
  timezone: string;
  referrer: string;
  path: string;
  visitedAt: string;
}

export type VisitorNoteCategory = 'Öneri' | 'Tebrik & Mesaj' | 'Fikir & İstek';

export interface VisitorNote {
  id: string;
  authorName: string;
  category: VisitorNoteCategory;
  message: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface JournalDataset {
  profile: CoupleProfile;
  memories: MemoryEntry[];
  capsules: TimeCapsule[];
  milestones: Milestone[];
  bucketList: BucketItem[];
  weddingTasks: WeddingTask[];
  loveNotes: LoveNote[];
  coupons: CouponItem[];
  songs: SongItem[];
  dictionary: DictionaryTerm[];
  visitedPlaces: VisitedPlace[];
}
