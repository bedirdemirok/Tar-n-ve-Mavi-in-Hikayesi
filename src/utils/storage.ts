import {
  isRemovedCityStoryText,
  REMOVED_STARTER_MEMORY_IDS,
  STARTER_DATASET,
} from '../data/starterData';
import { JournalDataset } from '../types';
import { sha256Hex } from './hash';

const STORAGE_KEY = 'bizim_defterimiz_v4';
const LEGACY_KEYS = ['bizim_defterimiz_v3', 'bizim_defterimiz_v2', 'bizim_defterimiz_v1'];
const BUCKET_LIST_PLANNED_MIGRATION_KEY = 'bizim_defterimiz_bucket_list_planned_v1';

const INJECTED_CURATED_KEY = 'bizim_defterimiz_curated_v2';

function getInjectedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(INJECTED_CURATED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function markInjectedIds(ids: string[]) {
  try {
    const current = getInjectedIds();
    ids.forEach((id) => current.add(id));
    localStorage.setItem(INJECTED_CURATED_KEY, JSON.stringify(Array.from(current)));
  } catch {
    // Ignore storage issues
  }
}

export function loadJournalData(): JournalDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_KEYS) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw) as Partial<JournalDataset>;
          const starterIds = new Set(STARTER_DATASET.memories.map((m) => m.id));
          const customMemories = Array.isArray(legacy.memories)
            ? legacy.memories.filter(
                (m) =>
                  !starterIds.has(m.id) &&
                  !REMOVED_STARTER_MEMORY_IDS.has(m.id) &&
                  typeof m.imageUrl === 'string' &&
                  m.imageUrl.trim().length > 0 &&
                  !isRemovedCityStoryText(m.title, m.location, m.story)
              )
            : [];
          if (customMemories.length > 0) {
            return {
              ...STARTER_DATASET,
              memories: [...customMemories, ...STARTER_DATASET.memories],
            };
          }
          break;
        }
      }
      localStorage.setItem(BUCKET_LIST_PLANNED_MIGRATION_KEY, '1');
      return STARTER_DATASET;
    }
    const parsed = JSON.parse(raw) as Partial<JournalDataset>;
    if (!parsed.profile || !Array.isArray(parsed.memories) || !Array.isArray(parsed.capsules)) {
      return STARTER_DATASET;
    }
    const profile = { ...STARTER_DATASET.profile, ...parsed.profile };
    if (
      profile.partnerOneName.trim().toLocaleLowerCase('tr-TR') === 'bedir' &&
      profile.partnerTwoName.trim().toLocaleLowerCase('tr-TR') === 'birgül'
    ) {
      profile.partnerOneName = 'Birgül';
      profile.partnerTwoName = 'Bedir';
    }
    if (
      profile.subtitle ===
      'Birgül ve Bedir’in birlikte biriktirdiği küçük anların, gidilen yolların ve geleceğe mühürlenen mektupların ortak arşivi.'
    ) {
      profile.subtitle = STARTER_DATASET.profile.subtitle;
    }
    if (
      profile.coverQuote ===
      'Zaman geçerken her detayı hatırlamak değil, aynı sayfaya dönüp yeniden gülümseyebilmek için.'
    ) {
      profile.coverQuote = STARTER_DATASET.profile.coverQuote;
    }

    const alreadyInjected = getInjectedIds();
    const newlyInjected: string[] = [];
    const resetBucketCompletion = localStorage.getItem(BUCKET_LIST_PLANNED_MIGRATION_KEY) !== '1';

    const memoriesList = parsed.memories
      .filter(
        (m) =>
          !REMOVED_STARTER_MEMORY_IDS.has(m.id) &&
          (typeof m.imageUrl === 'string' && m.imageUrl.trim().length > 0 ||
            (Array.isArray(m.imageUrls) && m.imageUrls.length > 0 && m.imageUrls.some((u) => typeof u === 'string' && u.trim().length > 0))) &&
          !isRemovedCityStoryText(m.title, m.location, m.story)
      )
      .map((m) => {
        if (m.id === 'mem-c180-sivas') {
          return {
            ...m,
            title: 'Mercedesci Birgül · Askere Gidiş Öncesi Yolculuk',
            story:
              '6 Mart 2026 — Askere gitmeden bir gün önce Sivas Merkez’de Mercedesci Birgül, benim arabamın direksiyonunda birlikte çıktığımız yolculukta beni yolcu etti. Ellerimiz kenetli, gülüşümüzle vedayı yumuşattığımız o unutulmaz an.',
          };
        }
        if (m.id === 'mem-kardesler-tepesi-cicek') {
          return {
            ...m,
            title: 'Sevgililer Günü · Kardeşler Tepesi',
            story:
              'Sevgililer Günü’nde Birgül’ün yanında olmak, kalbimin en güzel duygularını ona daha derinden anlatmak için çok anlamlıydı. Sivas’ın Kardeşler Tepesi’nde birlikte geçirdiğimiz o an; gülüşümüz, sevginin sıcaklığı ve geleceğe birlikte yürüyeceğimize dair verdiğimiz sözlerle kalbimde özel bir yer tuttu.',
            imageUrl: '/assets/aistudio/kardesler_tepesi_cicek_collage.jpg',
            imageUrls: ['/assets/aistudio/kardesler_tepesi_cicek_collage.jpg'],
          };
        }
        if (m.id === 'mem-c180-sivas' && m.location === 'Sivas') {
          return { ...m, location: 'Merkez, Sivas' };
        }
        if (
          m.id === 'mem-behrampasa-otel-sivas' &&
          (m.story.includes('helal kazancımdan') || m.title.includes('Helal Kazanç'))
        ) {
          return {
            ...m,
            title: 'Behrampaşa Otel · Akşam Yemeğimiz',
            story:
              'Sivas Behrampaşa Otel’de baş başa yediğimiz o güzel akşam yemeği. Onu çok seviyorum; karşımda oturup iştahla yediğini görmek beni çok mutlu ediyor.',
          };
        }
        return m;
      });
    for (const mem of STARTER_DATASET.memories) {
      if (!alreadyInjected.has(mem.id) && !memoriesList.some((m) => m.id === mem.id)) {
        memoriesList.unshift(mem);
        newlyInjected.push(mem.id);
      }
    }
    const valentineMemory = STARTER_DATASET.memories.find(
      (m) => m.id === 'mem-kardesler-tepesi-cicek'
    );
    if (valentineMemory) {
      const existingIndex = memoriesList.findIndex(
        (m) => m.id === 'mem-kardesler-tepesi-cicek'
      );
      if (existingIndex >= 0) {
        memoriesList[existingIndex] = valentineMemory;
      } else {
        memoriesList.unshift(valentineMemory);
      }
      newlyInjected.push(valentineMemory.id);
    }

    const rawPlaces = Array.isArray(parsed.visitedPlaces)
      ? parsed.visitedPlaces
      : STARTER_DATASET.visitedPlaces;
    const placesList = rawPlaces
      .filter((p) => !isRemovedCityStoryText(p.name, p.city, p.country, p.note))
      .map((p) => {
        if (p.id === 'plc-sivas-ugurlama') {
          return {
            ...p,
            name: 'Sivas Merkez · Askerlik Yolculuğu',
            city: 'Merkez, Sivas',
            note: 'Askere gitmeden bir gün önce Mercedesci Birgül ile çıktığımız yolculukta yolcu ediliş günü.',
          };
        }
        return p;
      });
    for (const plc of STARTER_DATASET.visitedPlaces) {
      if (!alreadyInjected.has(plc.id) && !placesList.some((p) => p.id === plc.id)) {
        placesList.unshift(plc);
        newlyInjected.push(plc.id);
      }
    }

    // Remove ceramic workshop & Before Sunrise items and add expanded realistic bucket list
    const removedBucketIds = new Set(['buc-3', 'buc-4']);
    const bucketList = (Array.isArray(parsed.bucketList)
      ? parsed.bucketList
      : STARTER_DATASET.bucketList
    )
      .filter(
        (item) =>
          !removedBucketIds.has(item.id) &&
          !isRemovedCityStoryText(item.title, item.note)
      )
      .map((item) => ({ ...item, completed: false }));
    for (const buc of STARTER_DATASET.bucketList) {
      if (!alreadyInjected.has(buc.id) && !bucketList.some((b) => b.id === buc.id)) {
        bucketList.push(buc);
        newlyInjected.push(buc.id);
      }
    }

    // Replace legacy Mavis note with Tarcin notes & expand
    const legacyNotes = Array.isArray(parsed.loveNotes) ? parsed.loveNotes : STARTER_DATASET.loveNotes;
    const loveNotes = legacyNotes.map((n) => {
      if (n.id === 'not-1' && n.text.includes('Maviş')) {
        return STARTER_DATASET.loveNotes[0];
      }
      if (n.id === 'not-6' && n.text.includes('Maviş ile Tarçın')) {
        return STARTER_DATASET.loveNotes[5];
      }
      return n;
    });
    for (const note of STARTER_DATASET.loveNotes) {
      if (!alreadyInjected.has(note.id) && !loveNotes.some((n) => n.id === note.id)) {
        loveNotes.push(note);
        newlyInjected.push(note.id);
      }
    }

    // Wedding tasks checklist
    const weddingTasks = Array.isArray(parsed.weddingTasks)
      ? parsed.weddingTasks
      : [...STARTER_DATASET.weddingTasks];
    for (const task of STARTER_DATASET.weddingTasks) {
      if (!alreadyInjected.has(task.id) && !weddingTasks.some((t) => t.id === task.id)) {
        weddingTasks.push(task);
        newlyInjected.push(task.id);
      }
    }

    if (newlyInjected.length > 0) {
      markInjectedIds(newlyInjected);
    }
    if (resetBucketCompletion) {
      localStorage.setItem(BUCKET_LIST_PLANNED_MIGRATION_KEY, '1');
    }

    const pinCode =
      typeof profile.pinCode === 'string' && profile.pinCode.length >= 4 ? profile.pinCode : '1001';

    return {
      profile: {
        ...profile,
        pinEnabled: typeof profile.pinEnabled === 'boolean' ? profile.pinEnabled : true,
        pinCode,
        pinHash: profile.pinHash || sha256Hex(pinCode),
        pinHint:
          typeof profile.pinHint === 'string' && !profile.pinHint.includes('1001')
            ? profile.pinHint
            : STARTER_DATASET.profile.pinHint,
      },
      memories: memoriesList,
      capsules: parsed.capsules,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : STARTER_DATASET.milestones,
      bucketList,
      weddingTasks,
      loveNotes,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : STARTER_DATASET.coupons,
      songs: (() => {
        const list = Array.isArray(parsed.songs) ? parsed.songs : STARTER_DATASET.songs;
        const eliniVer = STARTER_DATASET.songs.find((s) => s.id === 'sng-elini-ver');
        if (
          eliniVer &&
          !list.some((s) => s.id === 'sng-elini-ver' || s.title.toLocaleLowerCase('tr-TR') === 'elini ver')
        ) {
          return [eliniVer, ...list];
        }
        return list;
      })(),
      dictionary: Array.isArray(parsed.dictionary) ? parsed.dictionary : STARTER_DATASET.dictionary,
      visitedPlaces: placesList,
    };
  } catch {
    return STARTER_DATASET;
  }
}

export function saveJournalData(data: JournalDataset): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded or unavailable; ignore gracefully
  }
}

export function resetJournalData(): JournalDataset {
  saveJournalData(STARTER_DATASET);
  return STARTER_DATASET;
}

export function compressImageFile(file: File, maxWidth = 960, quality = 0.74): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      img.onload = () => {
        // HEIC/HEIF format destekleme kontrolü - tarayıcı doğrudan desteklese de fallback ekleyelim
        let targetWidth = img.width > maxWidth ? maxWidth : img.width;
        let currentQuality = quality;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // Canvas context yoksa orijinal boyuttaki data URL'i döndür (daha büyük olabilir ama en az çalışır)
          resolve(reader.result as string);
          return;
        }

        let dataUrl = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const scale = targetWidth / img.width;
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
          // Max 500KB'ye kadar küçültmeye çalış
          if (dataUrl.length <= 500_000) break;
          targetWidth = Math.round(targetWidth * 0.75);
          currentQuality = Math.max(0.3, currentQuality - 0.1);
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
