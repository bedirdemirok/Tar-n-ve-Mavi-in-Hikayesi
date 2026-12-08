import { STARTER_DATASET } from '../data/starterData';
import { JournalDataset } from '../types';

const STORAGE_KEY = 'bizim_defterimiz_v4';
const LEGACY_KEYS = ['bizim_defterimiz_v3', 'bizim_defterimiz_v2', 'bizim_defterimiz_v1'];

const INJECTED_CURATED_KEY = 'bizim_defterimiz_curated_v1';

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
            ? legacy.memories.filter((m) => !starterIds.has(m.id))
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

    const memoriesList = parsed.memories.map((m) =>
      m.id === 'mem-c180-sivas' && m.location === 'Sivas' ? { ...m, location: 'Merkez, Sivas' } : m
    );
    for (const curatedId of [
      'mem-c180-sivas',
      'mem-asker-donusu-sivas',
      'mem-kahve-nisan-sivas',
      'mem-kardesler-tepesi-cicek',
      'mem-demirok-villasi-aksam-yemegi',
      'mem-cumhuriyet-yuksek-lisans',
      'mem-behrampasa-otel-sivas',
    ]) {
      const mem = STARTER_DATASET.memories.find((m) => m.id === curatedId);
      if (mem && !alreadyInjected.has(mem.id) && !memoriesList.some((m) => m.id === mem.id)) {
        memoriesList.unshift(mem);
        newlyInjected.push(mem.id);
      }
    }

    const rawPlaces = Array.isArray(parsed.visitedPlaces)
      ? parsed.visitedPlaces
      : STARTER_DATASET.visitedPlaces;
    const placesList = rawPlaces.map((p) =>
      p.id === 'plc-sivas-ugurlama' && p.city === 'Sivas'
        ? { ...p, name: 'Sivas Merkez · Askerlik Yolculuğu', city: 'Merkez, Sivas' }
        : p
    );
    for (const curatedPlaceId of [
      'plc-sivas-ugurlama',
      'plc-sivas-kavusma',
      'plc-sivas-kahve-efendi',
      'plc-kardesler-tepesi',
      'plc-karsiyaka-demirok-villasi',
      'plc-sivas-cumhuriyet-univ',
      'plc-sivas-behrampasa-otel',
    ]) {
      const plc = STARTER_DATASET.visitedPlaces.find((p) => p.id === curatedPlaceId);
      if (plc && !alreadyInjected.has(plc.id) && !placesList.some((p) => p.id === plc.id)) {
        placesList.unshift(plc);
        newlyInjected.push(plc.id);
      }
    }

    if (newlyInjected.length > 0) {
      markInjectedIds(newlyInjected);
    }

    return {
      profile: {
        ...profile,
        pinEnabled: typeof profile.pinEnabled === 'boolean' ? profile.pinEnabled : true,
        pinCode: typeof profile.pinCode === 'string' && profile.pinCode.length >= 4 ? profile.pinCode : '1001',
        pinHint:
          typeof profile.pinHint === 'string' &&
          !profile.pinHint.includes('1001')
            ? profile.pinHint
            : STARTER_DATASET.profile.pinHint,
      },
      memories: memoriesList,
      capsules: parsed.capsules,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : STARTER_DATASET.milestones,
      bucketList: Array.isArray(parsed.bucketList) ? parsed.bucketList : STARTER_DATASET.bucketList,
      loveNotes: Array.isArray(parsed.loveNotes) ? parsed.loveNotes : STARTER_DATASET.loveNotes,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : STARTER_DATASET.coupons,
      songs: (() => {
        const list = Array.isArray(parsed.songs) ? parsed.songs : STARTER_DATASET.songs;
        const eliniVer = STARTER_DATASET.songs.find((s) => s.id === 'sng-elini-ver');
        if (eliniVer && !list.some((s) => s.id === 'sng-elini-ver' || s.title.toLocaleLowerCase('tr-TR') === 'elini ver')) {
          return [eliniVer, ...list];
        }
        return list;
      })(),
      dictionary: Array.isArray(parsed.dictionary) ? parsed.dictionary : STARTER_DATASET.dictionary,
      quizQuestions: Array.isArray(parsed.quizQuestions)
        ? parsed.quizQuestions
        : STARTER_DATASET.quizQuestions,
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
        let targetWidth = img.width > maxWidth ? maxWidth : img.width;
        let currentQuality = quality;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        let dataUrl = '';
        for (let attempt = 0; attempt < 4; attempt++) {
          const scale = targetWidth / img.width;
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
          if (dataUrl.length <= 360_000) break;
          targetWidth = Math.round(targetWidth * 0.78);
          currentQuality = Math.max(0.5, currentQuality - 0.1);
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
