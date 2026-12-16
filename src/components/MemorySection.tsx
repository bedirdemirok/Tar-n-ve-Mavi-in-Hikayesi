import {
  ArrowUpDown,
  Calendar,
  Clock,
  Heart,
  ImageOff,
  LayoutGrid,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MemoryCategory, MemoryEntry, VisitedPlace } from '../types';
import { formatTurkishMonthYear } from '../utils/date';
import { VisitedMapTab } from './VisitedMapTab';

export type MemoryViewMode = 'gallery' | 'timeline' | 'map' | 'videos';

interface MemorySectionProps {
  memories: MemoryEntry[];
  visitedPlaces: VisitedPlace[];
  viewMode: MemoryViewMode;
  canEdit: boolean;
  onViewModeChange: (mode: MemoryViewMode) => void;
  onSelectMemory: (memory: MemoryEntry) => void;
  onToggleFavorite?: (id: string) => void;
  onLikeMemory?: (id: string, nextLikes: number) => void;
  onAddMemory: () => void;
  onAddVisitedPlace: (place: Omit<VisitedPlace, 'id' | 'createdAt'>) => void;
  onDeleteVisitedPlace: (id: string) => void;
}

type FilterOption = 'Tümü' | MemoryCategory;
type SortOrder = 'newest' | 'oldest';

const FILTER_OPTIONS: FilterOption[] = [
  'Tümü',
  'İlkler',
  'Seyahat',
  'Günlük Anlar',
  'Özel Günler',
];

const TURKISH_MONTHS: { value: string; label: string }[] = [
  { value: '01', label: 'Ocak' },
  { value: '02', label: 'Şubat' },
  { value: '03', label: 'Mart' },
  { value: '04', label: 'Nisan' },
  { value: '05', label: 'Mayıs' },
  { value: '06', label: 'Haziran' },
  { value: '07', label: 'Temmuz' },
  { value: '08', label: 'Ağustos' },
  { value: '09', label: 'Eylül' },
  { value: '10', label: 'Ekim' },
  { value: '11', label: 'Kasım' },
  { value: '12', label: 'Aralık' },
];

const LIKED_IDS_STORAGE_KEY = 'tarcin_mavis_liked_memory_ids_v1';
const LIKE_COUNTS_STORAGE_KEY = 'tarcin_mavis_memory_like_counts_v1';

function readLikedIds(): string[] {
  try {
    const raw = localStorage.getItem(LIKED_IDS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readStoredCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LIKE_COUNTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function extractCityFromLocation(location: string): string {
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 1) {
    return parts[parts.length - 1];
  }
  return '';
}

function MemoryCardImage({
  imageUrl,
  title,
  onDoubleClick,
  justLiked,
}: {
  imageUrl?: string;
  title: string;
  onDoubleClick: () => void;
  justLiked: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || failed) {
    return (
      <div
        onDoubleClick={onDoubleClick}
        title="Beğenmek için iki kez tıkla"
        className="relative aspect-[4/3] w-full bg-[#161418] border-b border-zinc-800 flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer"
      >
        <ImageOff className="w-6 h-6 text-zinc-500 mb-2" aria-hidden="true" />
        <p className="font-serif text-lg text-zinc-300 line-clamp-2">{title}</p>
        {justLiked && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
            <Heart className="w-14 h-14 fill-[#E11D48] text-[#E11D48] drop-shadow" aria-hidden="true" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onDoubleClick={onDoubleClick}
      title="Beğenmek için iki kez tıkla"
      className="relative aspect-[4/3] w-full overflow-hidden bg-[#161418] border-b border-zinc-800 select-none cursor-pointer"
    >
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-[center_35%] brightness-95 contrast-105 transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
      />
      {justLiked && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <Heart className="w-16 h-16 fill-[#E11D48] text-[#E11D48] drop-shadow-lg" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function MemorySection({
  memories,
  visitedPlaces,
  viewMode,
  canEdit,
  onViewModeChange,
  onSelectMemory,
  onLikeMemory,
  onAddMemory,
  onAddVisitedPlace,
  onDeleteVisitedPlace,
}: MemorySectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('Tümü');
  const [selectedYear, setSelectedYear] = useState<string>('Tümü');
  const [selectedMonth, setSelectedMonth] = useState<string>('Tümü');
  const [selectedLocation, setSelectedLocation] = useState<string>('Tümü');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  const [likedIds, setLikedIds] = useState<string[]>(() => readLikedIds());
  const [extraLikes, setExtraLikes] = useState<Record<string, number>>(() => readStoredCounts());
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const [likeNotice, setLikeNotice] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      localStorage.setItem(LIKED_IDS_STORAGE_KEY, JSON.stringify(likedIds));
    } catch {
      // Depolama hatasi yok sayilir
    }
  }, [likedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LIKE_COUNTS_STORAGE_KEY, JSON.stringify(extraLikes));
    } catch {
      // Depolama hatasi yok sayilir
    }
  }, [extraLikes]);

  function getMemoryLikes(memory: MemoryEntry): number {
    const base = typeof memory.likes === 'number' ? memory.likes : 0;
    const added = typeof extraLikes[memory.id] === 'number' ? extraLikes[memory.id] : 0;
    return Math.max(base, added);
  }

  function handleDoubleClickMemory(memory: MemoryEntry) {
    const alreadyLiked = likedIds.includes(memory.id);
    if (alreadyLiked) {
      setLikeNotice((prev) => ({
        ...prev,
        [memory.id]: 'Bu fotoğrafı zaten beğendin.',
      }));
      return;
    }

    const currentTotal = getMemoryLikes(memory);
    const nextTotal = currentTotal + 1;

    setLikedIds((prev) => (prev.includes(memory.id) ? prev : [...prev, memory.id]));
    setExtraLikes((prev) => ({
      ...prev,
      [memory.id]: nextTotal,
    }));
    setPulsingId(memory.id);
    setLikeNotice((prev) => ({
      ...prev,
      [memory.id]: 'Beğenildi',
    }));
    onLikeMemory?.(memory.id, nextTotal);

    window.setTimeout(() => {
      setPulsingId((prev) => (prev === memory.id ? null : prev));
    }, 650);
  }

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const m of memories) {
      const y = m.date?.slice(0, 4);
      if (y && /^\d{4}$/.test(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [memories]);

  const locationOptions = useMemo(() => {
    const cityMap = new Map<string, string>();
    const exactMap = new Map<string, string>();

    for (const m of memories) {
      const raw = (m.location || '').trim();
      if (!raw) continue;
      const exactKey = raw.toLocaleLowerCase('tr-TR');
      if (!exactMap.has(exactKey)) exactMap.set(exactKey, raw);

      const city = extractCityFromLocation(raw);
      if (city) {
        const cityKey = city.toLocaleLowerCase('tr-TR');
        if (!cityMap.has(cityKey)) cityMap.set(cityKey, city);
      }
    }

    const cities = Array.from(cityMap.values()).sort((a, b) => a.localeCompare(b, 'tr-TR'));
    const exacts = Array.from(exactMap.values())
      .filter((loc) => !cityMap.has(loc.toLocaleLowerCase('tr-TR')))
      .sort((a, b) => a.localeCompare(b, 'tr-TR'));

    return { cities, exacts };
  }, [memories]);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const targetLoc = selectedLocation.trim().toLocaleLowerCase('tr-TR');

    return [...memories]
      .sort((a, b) => {
        const cmp = sortOrder === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
        if (cmp !== 0) return cmp;
        return sortOrder === 'newest'
          ? b.createdAt.localeCompare(a.createdAt)
          : a.createdAt.localeCompare(b.createdAt);
      })
      .filter((item) => {
        if (activeFilter !== 'Tümü' && item.category !== activeFilter) return false;
        if (selectedYear !== 'Tümü' && !item.date.startsWith(selectedYear)) return false;
        if (selectedMonth !== 'Tümü' && item.date.slice(5, 7) !== selectedMonth) return false;
        if (selectedLocation !== 'Tümü') {
          const itemLoc = (item.location || '').trim().toLocaleLowerCase('tr-TR');
          const itemCity = extractCityFromLocation(item.location || '').toLocaleLowerCase('tr-TR');
          if (itemLoc !== targetLoc && itemCity !== targetLoc) return false;
        }
        if (!q) return true;
        return (
          item.title.toLocaleLowerCase('tr-TR').includes(q) ||
          item.location.toLocaleLowerCase('tr-TR').includes(q) ||
          item.story.toLocaleLowerCase('tr-TR').includes(q)
        );
      });
  }, [
    memories,
    activeFilter,
    selectedYear,
    selectedMonth,
    selectedLocation,
    sortOrder,
    searchQuery,
  ]);

  const timelineGroups = useMemo(() => {
    const groups: Record<string, MemoryEntry[]> = {};
    for (const memory of filteredMemories) {
      const year = memory.date.slice(0, 4) || 'Diğer';
      if (!groups[year]) groups[year] = [];
      groups[year].push(memory);
    }
    return Object.entries(groups).sort((a, b) =>
      sortOrder === 'newest' ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0])
    );
  }, [filteredMemories, sortOrder]);

  const hasActiveFilters =
    activeFilter !== 'Tümü' ||
    selectedYear !== 'Tümü' ||
    selectedMonth !== 'Tümü' ||
    selectedLocation !== 'Tümü' ||
    sortOrder !== 'newest' ||
    searchQuery.trim() !== '';

  function resetAllFilters() {
    setActiveFilter('Tümü');
    setSelectedYear('Tümü');
    setSelectedMonth('Tümü');
    setSelectedLocation('Tümü');
    setSortOrder('newest');
    setSearchQuery('');
  }

  function handleQuickLocationFilter(location: string) {
    const clean = location.trim();
    if (!clean) return;
    setSelectedLocation((prev) =>
      prev.toLocaleLowerCase('tr-TR') === clean.toLocaleLowerCase('tr-TR') ? 'Tümü' : clean
    );
    if (viewMode === 'map') onViewModeChange('gallery');
  }

  return (
    <section id="ani-defteri" className="py-12 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tracking-tight">
              1. Ortak Anı Defteri
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-xl">
              İlk buluşmadan küçük günlük detaylara kadar tüm fotoğraflı anılarınız tarihine ve yerine göre burada saklanır.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 overflow-x-auto">
            <div
              role="group"
              aria-label="Görünüm seçimi"
              className="inline-flex items-center p-1 rounded-lg bg-[#141316] border border-zinc-800"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('gallery')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'gallery' ? 'bg-zinc-800 text-[#F5F2EB]' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Galeri</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('timeline')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'timeline' ? 'bg-zinc-800 text-[#F5F2EB]' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Zaman Çizelgesi</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('map')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'map' ? 'bg-[#9F1239] text-white' : 'text-zinc-300 hover:text-[#F5F2EB]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Harita Görünümü</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('videos')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'videos' ? 'bg-[#9F1239] text-white' : 'text-zinc-300 hover:text-[#F5F2EB]'
                }`}
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kısa Videolar</span>
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'map' ? (
          <div className="space-y-6">
            {locationOptions.exacts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-zinc-800 text-xs text-zinc-400">
                <span className="text-zinc-300 font-medium">Anı Konumları:</span>
                {locationOptions.exacts.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleQuickLocationFilter(loc)}
                    className="px-2.5 py-1 rounded-md border border-zinc-800 bg-[#121113] text-zinc-300 hover:text-[#E2BF6B] hover:border-zinc-700 transition-colors cursor-pointer"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}

            <VisitedMapTab
              places={visitedPlaces}
              canEdit={canEdit}
              onAddPlace={onAddVisitedPlace}
              onDeletePlace={onDeleteVisitedPlace}
            />
          </div>
        ) : viewMode === 'videos' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <article className="rounded-2xl border border-zinc-800 bg-[#121113] overflow-hidden">
              <div className="aspect-[9/16] max-h-[620px] bg-black">
                <video controls playsInline preload="metadata" className="w-full h-full object-contain">
                  <source src="/assets/videos/bc74448b-5785-452e-b98f-9de156d3aa15.mp4" type="video/mp4" />
                  Tarayıcınız video oynatmayı desteklemiyor.
                </video>
              </div>
              <div className="p-5">
                <p className="text-xs uppercase tracking-[0.18em] text-[#E2BF6B] mb-2">Kısa Video</p>
                <h3 className="font-serif text-xl font-semibold text-[#F5F2EB]">İlk Kısa Anımız</h3>
              </div>
            </article>
          </div>
        ) : (
          <>
            <div className="space-y-4 pb-6 mb-8 border-b border-zinc-800">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FILTER_OPTIONS.map((option) => {
                    const active = activeFilter === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setActiveFilter(option)}
                        className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#9F1239] text-white'
                            : 'bg-[#121113] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB] hover:border-zinc-700'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full lg:w-72 shrink-0">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Anı, yer veya hikâye ara..."
                    aria-label="Anı defterinde ara"
                    className="w-full pl-10 pr-4 py-2.5 min-h-[40px] rounded-lg bg-[#121113] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#121113] px-3 min-h-[40px]">
                    <Calendar className="w-3.5 h-3.5 text-[#E2BF6B] shrink-0" aria-hidden="true" />
                    <select
                      aria-label="Yıla göre ayıkla"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-2 pr-1 cursor-pointer"
                    >
                      <option value="Tümü" className="bg-[#121113]">Tüm Yıllar</option>
                      {availableYears.map((y) => (
                        <option key={y} value={y} className="bg-[#121113]">{y}</option>
                      ))}
                    </select>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#121113] px-3 min-h-[40px]">
                    <select
                      aria-label="Aya göre ayıkla"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-2 pr-1 cursor-pointer"
                    >
                      <option value="Tümü" className="bg-[#121113]">Tüm Aylar</option>
                      {TURKISH_MONTHS.map((m) => (
                        <option key={m.value} value={m.value} className="bg-[#121113]">{m.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#121113] px-3 min-h-[40px]">
                    <MapPin className="w-3.5 h-3.5 text-[#E2BF6B] shrink-0" aria-hidden="true" />
                    <select
                      aria-label="Yerine göre ayıkla"
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-2 pr-1 cursor-pointer max-w-[200px]"
                    >
                      <option value="Tümü" className="bg-[#121113]">Tüm Yerler</option>
                      {locationOptions.cities.length > 0 && (
                        <optgroup label="Şehir / Bölge" className="bg-[#121113] text-zinc-400">
                          {locationOptions.cities.map((city) => (
                            <option key={`city-${city}`} value={city} className="bg-[#121113] text-[#F5F2EB]">{city}</option>
                          ))}
                        </optgroup>
                      )}
                      {locationOptions.exacts.length > 0 && (
                        <optgroup label="Tam Konum" className="bg-[#121113] text-zinc-400">
                          {locationOptions.exacts.map((loc) => (
                            <option key={`loc-${loc}`} value={loc} className="bg-[#121113] text-[#F5F2EB]">{loc}</option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#121113] px-3 min-h-[40px]">
                    <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                    <select
                      aria-label="Tarih sıralaması"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                      className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-2 pr-1 cursor-pointer"
                    >
                      <option value="newest" className="bg-[#121113]">Yeniden Eskiye</option>
                      <option value="oldest" className="bg-[#121113]">Eskiden Yeniye</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono tabular-nums">
                  <span>{filteredMemories.length} anı</span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#161418] text-xs font-sans font-medium text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Temizle</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {filteredMemories.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-[#121113] p-12 text-center">
                <p className="font-serif text-2xl text-[#F5F2EB] mb-2">Bu kritere uygun bir anı bulunamadı</p>
                <p className="text-sm text-zinc-400 mb-6">
                  Tarih, yer veya arama filtresini değiştirebilir ya da yeni bir anı ekleyebilirsiniz.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#161418] text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Filtreleri Temizle
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={onAddMemory}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Yeni Anı Ekle</span>
                    </button>
                  )}
                </div>
              </div>
            ) : viewMode === 'gallery' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {filteredMemories.map((memory) => {
                  const totalLikes = getMemoryLikes(memory);
                  const isLikedByVisitor = likedIds.includes(memory.id);
                  const notice = likeNotice[memory.id];

                  return (
                    <article
                      key={memory.id}
                      className="group rounded-2xl border border-zinc-800 bg-[#121113] overflow-hidden flex flex-col transition-colors hover:border-zinc-700"
                    >
                      <MemoryCardImage
                        imageUrl={memory.imageUrl}
                        title={memory.title}
                        onDoubleClick={() => handleDoubleClickMemory(memory)}
                        justLiked={pulsingId === memory.id}
                      />

                      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <p className="text-xs text-zinc-400 font-mono tabular-nums">
                              {formatTurkishMonthYear(memory.date)} ·{' '}
                              {memory.location ? (
                                <button
                                  type="button"
                                  onClick={() => handleQuickLocationFilter(memory.location)}
                                  title="Bu yere göre ayıkla"
                                  className="hover:text-[#E2BF6B] hover:underline underline-offset-4 cursor-pointer"
                                >
                                  {memory.location}
                                </button>
                              ) : (
                                'Konum belirtilmedi'
                              )}{' '}
                              · {memory.category}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectMemory(memory)}
                            className="text-left cursor-pointer"
                          >
                            <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB] group-hover:text-rose-300 transition-colors mb-2">
                              {memory.title}
                            </h3>
                          </button>

                          <p className="text-sm text-zinc-300 leading-relaxed line-clamp-3">
                            {memory.story}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => onSelectMemory(memory)}
                              className="text-xs font-medium text-[#E2BF6B] hover:text-[#F5F2EB] underline underline-offset-4 transition-colors py-1 cursor-pointer"
                            >
                              Hikâyeyi Oku
                            </button>
                            <span className="text-[11px] text-zinc-500">
                              Beğenmek için fotoğrafa 2 kez tıkla
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-zinc-200">
                              <Heart
                                className={`w-3.5 h-3.5 ${
                                  isLikedByVisitor ? 'fill-[#E11D48] text-[#E11D48]' : 'text-rose-400/80'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{totalLikes} beğeni</span>
                            </span>
                            {notice && <span className="text-[11px] text-zinc-400">{notice}</span>}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-10">
                {timelineGroups.map(([year, items]) => (
                  <div key={year} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-2">
                      <p className="font-serif text-3xl font-semibold text-[#E2BF6B] font-mono tabular-nums sticky top-24">
                        {year}
                      </p>
                    </div>
                    <div className="lg:col-span-10 divide-y divide-zinc-800 border border-zinc-800 bg-[#121113] rounded-2xl overflow-hidden">
                      {items.map((memory) => {
                        const totalLikes = getMemoryLikes(memory);
                        const isLikedByVisitor = likedIds.includes(memory.id);

                        return (
                          <div
                            key={memory.id}
                            className="p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-zinc-400 font-mono tabular-nums mb-1.5">
                                {formatTurkishMonthYear(memory.date)} ·{' '}
                                {memory.location ? (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickLocationFilter(memory.location)}
                                    title="Bu yere göre ayıkla"
                                    className="hover:text-[#E2BF6B] hover:underline underline-offset-4 cursor-pointer"
                                  >
                                    {memory.location}
                                  </button>
                                ) : (
                                  'Konum belirtilmedi'
                                )}{' '}
                                · {memory.category}
                              </p>
                              <button
                                type="button"
                                onClick={() => onSelectMemory(memory)}
                                className="text-left cursor-pointer"
                              >
                                <h3 className="font-serif text-xl font-semibold text-[#F5F2EB] hover:text-rose-300 transition-colors mb-1">
                                  {memory.title}
                                </h3>
                              </button>
                              <p className="text-sm text-zinc-300 line-clamp-2 mb-2">
                                {memory.story}
                              </p>
                              <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-zinc-300">
                                <Heart
                                  className={`w-3.5 h-3.5 ${
                                    isLikedByVisitor ? 'fill-[#E11D48] text-[#E11D48]' : 'text-rose-400/80'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>{totalLikes} beğeni</span>
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectMemory(memory)}
                              className="px-4 py-2 min-h-[38px] rounded-lg border border-zinc-700 bg-[#161418] text-xs font-medium text-[#E2BF6B] hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                            >
                              Hikâyeyi Oku
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
