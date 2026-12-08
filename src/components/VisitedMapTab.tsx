import {
  APILoadingStatus,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  GestureHandling,
  Map3D,
  MapMode,
  Marker as EarthMarker,
  useMap3D,
  type Map3DClickEvent,
} from '@vis.gl/react-google-maps/3d';
import {
  AlertTriangle,
  Calendar,
  Globe2,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  FormEvent,
  WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { PlaceCategory, VisitedPlace } from '../types';
import { formatTurkishDate, getTodayIsoLocal } from '../utils/date';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

const CATEGORIES: ('Tümü' | PlaceCategory)[] = [
  'Tümü',
  'Şehir',
  'Kafe & Mekân',
  'Tatil',
  'Özel Durak',
];

const PLACE_CATEGORIES: PlaceCategory[] = [
  'Şehir',
  'Kafe & Mekân',
  'Tatil',
  'Özel Durak',
];

interface VisitedMapTabProps {
  places: VisitedPlace[];
  canEdit: boolean;
  onAddPlace: (place: Omit<VisitedPlace, 'id' | 'createdAt'>) => void;
  onDeletePlace: (id: string) => void;
}

function VisitedMapContent({
  places,
  canEdit,
  onAddPlace,
  onDeletePlace,
}: VisitedMapTabProps) {
  const map = useMap3D();
  const placesLib = useMapsLibrary('places');
  const maps3dLibrary = useMapsLibrary('maps3d');
  const loadingStatus = useApiLoadingStatus();

  const [quotaOrKeyError, setQuotaOrKeyError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | PlaceCategory>('Tümü');
  const [selectedYear, setSelectedYear] = useState<string>('Tümü');
  const [selectedLocation, setSelectedLocation] = useState<string>('Tümü');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedPlace, setSelectedPlace] = useState<VisitedPlace | null>(null);

  // Add pin form state
  const [searchQuery, setSearchQuery] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftCity, setDraftCity] = useState('');
  const [draftCountry, setDraftCountry] = useState('');
  const [draftLatLng, setDraftLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [draftPlaceId, setDraftPlaceId] = useState('');
  const [draftCategory, setDraftCategory] = useState<PlaceCategory>('Şehir');
  const [draftDate, setDraftDate] = useState(() => getTodayIsoLocal());
  const [draftNote, setDraftNote] = useState('');
  const [formError, setFormError] = useState('');

  const {
    suggestions,
    isLoading: isSearching,
    error: autocompleteError,
    retry: retrySearch,
    resetSession,
  } = useAutocompleteSuggestions(searchQuery);

  // Listen to global Google Maps quota / auth failure events
  useEffect(() => {
    const handleQuota = () => {
      setQuotaOrKeyError(
        'Google Haritalar geçici kota veya yapılandırma sınırına ulaştı. Lütfen kısa süre sonra tekrar deneyin.'
      );
    };
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
    };
  }, []);

  useEffect(() => {
    if (
      loadingStatus === APILoadingStatus.AUTH_FAILURE ||
      loadingStatus === APILoadingStatus.FAILED
    ) {
      setQuotaOrKeyError(
        'Google Haritalar servisi yüklenemedi. İnternet bağlantınızı ve API anahtarını kontrol edin.'
      );
    }
  }, [loadingStatus]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const p of places) {
      const y = p.visitDate?.slice(0, 4);
      if (y && /^\d{4}$/.test(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [places]);

  const availableLocations = useMemo(() => {
    const locs = new Set<string>();
    for (const p of places) {
      const label = (p.city || p.name || '').trim();
      if (label) locs.add(label);
    }
    return Array.from(locs).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [places]);

  const filteredPlaces = useMemo(() => {
    const list = places.filter((p) => {
      if (selectedCategory !== 'Tümü' && p.category !== selectedCategory) return false;
      if (selectedYear !== 'Tümü' && !p.visitDate.startsWith(selectedYear)) return false;
      if (selectedLocation !== 'Tümü') {
        const placeLabel = (p.city || p.name || '').trim().toLocaleLowerCase('tr-TR');
        const placeName = p.name.trim().toLocaleLowerCase('tr-TR');
        const target = selectedLocation.toLocaleLowerCase('tr-TR');
        if (placeLabel !== target && placeName !== target) return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? b.visitDate.localeCompare(a.visitDate)
        : a.visitDate.localeCompare(b.visitDate)
    );
  }, [places, selectedCategory, selectedYear, selectedLocation, sortOrder]);

  useEffect(() => {
    if (!map || filteredPlaces.length === 0) return;
    const latitudes = filteredPlaces.map((place) => place.lat);
    const longitudes = filteredPlaces.map((place) => place.lng);
    const center = {
      lat: (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
      lng: (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
      altitude: 0,
    };
    const span = Math.max(
      (Math.max(...latitudes) - Math.min(...latitudes)) * 111_000,
      (Math.max(...longitudes) - Math.min(...longitudes)) *
        111_000 *
        Math.cos((center.lat * Math.PI) / 180)
    );
    map.center = center;
    map.range = Math.min(18_000_000, Math.max(25_000, span * 2.5));
  }, [map, filteredPlaces]);

  const initialCamera = useMemo(() => {
    if (filteredPlaces.length === 0) {
      return {
        center: { lat: 39.2, lng: 32.5, altitude: 0 },
        range: 2_500_000,
      };
    }

    const latitudes = filteredPlaces.map((place) => place.lat);
    const longitudes = filteredPlaces.map((place) => place.lng);
    const center = {
      lat: (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
      lng: (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
      altitude: 0,
    };
    const span = Math.max(
      (Math.max(...latitudes) - Math.min(...latitudes)) * 111_000,
      (Math.max(...longitudes) - Math.min(...longitudes)) *
        111_000 *
        Math.cos((center.lat * Math.PI) / 180)
    );

    return {
      center,
      range: Math.min(18_000_000, Math.max(25_000, span * 2.5)),
    };
  }, [filteredPlaces]);

  const hasActiveFilters =
    selectedCategory !== 'Tümü' ||
    selectedYear !== 'Tümü' ||
    selectedLocation !== 'Tümü' ||
    sortOrder !== 'newest';

  const uniqueCitiesCount = useMemo(() => {
    const citySet = new Set(
      places.map((p) => (p.city || p.name).trim().toLocaleLowerCase('tr-TR')).filter(Boolean)
    );
    return citySet.size;
  }, [places]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setFormError('');
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport', 'addressComponents', 'id'],
        });
        if (!place.location) {
          setFormError('Seçilen yer için koordinat alınamadı.');
          return;
        }
        const lat = place.location.lat();
        const lng = place.location.lng();
        const components = place.addressComponents || [];
        const cityComp = components.find(
          (c) =>
            c.types.includes('locality') ||
            c.types.includes('administrative_area_level_1')
        );
        const countryComp = components.find((c) => c.types.includes('country'));

        setDraftName(place.displayName || suggestion.placePrediction.text.text);
        setDraftCity(cityComp?.longText || '');
        setDraftCountry(countryComp?.longText || '');
        setDraftLatLng({ lat, lng });
        setDraftPlaceId(place.id || '');
        setSearchQuery('');
        resetSession();

        if (map) {
          if (place.viewport) {
            const bounds = place.viewport.toJSON();
            map.center = {
              lat: (bounds.north + bounds.south) / 2,
              lng: (bounds.east + bounds.west) / 2,
              altitude: 0,
            };
            map.range = Math.max(
              2_000,
              Math.max(bounds.north - bounds.south, bounds.east - bounds.west) * 111_000 * 1.5
            );
          } else {
            map.center = { lat, lng, altitude: 0 };
            map.range = 25_000;
          }
        }
      } catch (err) {
        console.error('Place detail fetch failed:', err);
        const msg = err instanceof Error ? err.message : String(err);
        if (/429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceededError|quota/i.test(msg)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setFormError('Yer detayları alınırken hata oluştu.');
      }
    },
    [map, placesLib, resetSession]
  );

  const handleMapClick = useCallback(
    (ev: Map3DClickEvent) => {
      const position = ev.detail.position;
      if (!canEdit || !position) return;
      setFormError('');
      setDraftLatLng({
        lat: Number(position.lat.toFixed(6)),
        lng: Number(position.lng.toFixed(6)),
      });
      setDraftPlaceId('');
      setSelectedPlace(null);
    },
    [canEdit]
  );

  function handleSavePlace(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    if (!draftLatLng) {
      setFormError('Önce yukarıdan bir yer arayın veya harita üzerinde bir noktaya tıklayın.');
      return;
    }
    if (!draftName.trim()) {
      setFormError('Lütfen bu durak için bir ad girin.');
      return;
    }

    onAddPlace({
      name: draftName.trim(),
      city: draftCity.trim(),
      country: draftCountry.trim(),
      lat: draftLatLng.lat,
      lng: draftLatLng.lng,
      placeId: draftPlaceId || undefined,
      visitDate: draftDate || getTodayIsoLocal(),
      note: draftNote.trim() || undefined,
      category: draftCategory,
    });

    setDraftName('');
    setDraftCity('');
    setDraftCountry('');
    setDraftLatLng(null);
    setDraftPlaceId('');
    setDraftNote('');
    setFormError('');
  }

  function handleFocusPlace(place: VisitedPlace) {
    setSelectedPlace(place);
    if (map) {
      map.center = { lat: place.lat, lng: place.lng, altitude: 0 };
      map.range = place.category === 'Şehir' ? 250_000 : 25_000;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
            Gidilen Şehirler ve Ortak Duraklar Haritası
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            Birlikte keşfettiğiniz şehirleri, ilk kahve içtiğiniz kafeleri veya tatil rotalarınızı haritaya sabitleyin.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-300 font-mono tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
            {uniqueCitiesCount} Şehir
          </span>
          <span className="text-zinc-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#9F1239]" aria-hidden="true" />
            {places.length} Pin
          </span>
        </div>
      </div>

      {quotaOrKeyError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-900/70 bg-[#1B1115] p-4 flex items-start gap-3 text-sm text-rose-200"
        >
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium text-rose-100">Harita Servis Uyarısı</p>
            <p className="text-xs text-rose-300 mt-1">{quotaOrKeyError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Canvas */}
        <div className={canEdit ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'}>
          <div className="relative h-[420px] sm:h-[480px] w-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#0A090B]">
            {maps3dLibrary ? (
              <Map3D
                mode={MapMode.SATELLITE}
                gestureHandling={GestureHandling.AUTO}
                defaultCenter={initialCamera.center}
                defaultRange={initialCamera.range}
                defaultTilt={55}
                defaultHeading={0}
                onClick={canEdit ? handleMapClick : undefined}
                onError={() =>
                  setQuotaOrKeyError(
                    'Google Earth 3D haritası yüklenemedi. Maps JavaScript API ve fotogerçekçi 3D harita erişimi olan bir anahtar kullanın.'
                  )
                }
                style={{ width: '100%', height: '100%' }}
              >
                {filteredPlaces.map((place) => (
                  <EarthMarker
                    key={place.id}
                    position={{ lat: place.lat, lng: place.lng, altitude: 0 }}
                    title={place.name}
                    onClick={() => setSelectedPlace(place)}
                  >
                    <span
                      style={{
                        color: selectedPlace?.id === place.id ? '#E2BF6B' : '#9F1239',
                        fontSize: '28px',
                        textShadow: '0 2px 6px #000',
                        cursor: 'pointer',
                      }}
                    >
                      ●
                    </span>
                  </EarthMarker>
                ))}
                {canEdit && draftLatLng && (
                  <EarthMarker
                    position={{ ...draftLatLng, altitude: 0 }}
                    title="Seçilen yeni konum"
                  >
                    <span style={{ color: '#E2BF6B', fontSize: '28px' }}>●</span>
                  </EarthMarker>
                )}
              </Map3D>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-300">
                Google Earth 3D haritası yükleniyor…
              </div>
            )}
            {selectedPlace && (
              <div className="absolute left-3 bottom-3 z-10 max-w-[280px] rounded-xl border border-zinc-700 bg-[#141316]/95 p-4 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#E2BF6B]">
                      {selectedPlace.category}
                    </p>
                    <p className="font-serif text-lg font-semibold text-[#F5F2EB] mt-0.5">
                      {selectedPlace.name}
                    </p>
                    <p className="text-xs text-zinc-400 mt-1">
                      {[selectedPlace.city, selectedPlace.country].filter(Boolean).join(', ')} ·{' '}
                      {formatTurkishDate(selectedPlace.visitDate)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlace(null)}
                    aria-label="Konum bilgisini kapat"
                    className="text-zinc-400 hover:text-white"
                  >
                    ×
                  </button>
                </div>
                {selectedPlace.note && (
                  <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{selectedPlace.note}</p>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePlace(selectedPlace.id);
                      setSelectedPlace(null);
                    }}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    Pini Kaldır
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="text-xs text-zinc-400">
            {canEdit
              ? 'İpucu: Sağdaki arama kutusundan yer seçebilir veya doğrudan haritada istediğiniz noktaya tıklayarak yeni durak ekleyebilirsiniz.'
              : 'Harita üzerindeki pinlere tıklayarak durak notlarını inceleyebilirsiniz.'}
          </p>
        </div>

        {/* Search & Add Place Form (Owner Only) */}
        {canEdit && (
          <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-[#141316] p-5 sm:p-6 space-y-4">
            <h4 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
              Haritaya Yeni Durak Ekle
            </h4>

          {/* Places Autocomplete Search */}
          <div className="relative">
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Şehir veya Mekân Ara
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Örn: Kapadokya, Moda Sahili, Roma..."
                className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            {isSearching && (
              <p className="text-xs text-zinc-400 mt-1.5">Konumlar aranıyor…</p>
            )}

            {autocompleteError && (
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-rose-400">
                <span>Arama sırasında hata oluştu.</span>
                <button
                  type="button"
                  onClick={retrySearch}
                  className="underline cursor-pointer text-rose-300"
                >
                  Tekrar dene
                </button>
              </div>
            )}

            {suggestions.length > 0 && (
              <ul className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-zinc-800 bg-[#0A090B] divide-y divide-zinc-800">
                {suggestions.map((suggestion, idx) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;
                  return (
                    <li key={pred.placeId || idx}>
                      <button
                        type="button"
                        onClick={() => void handleSelectSuggestion(suggestion)}
                        className="w-full text-left px-3.5 py-2.5 text-xs text-zinc-200 hover:bg-[#1A181D] transition-colors cursor-pointer"
                      >
                        {pred.text.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <form onSubmit={handleSavePlace} className="space-y-3.5 pt-2 border-t border-zinc-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Yer / Şehir Başlığı *
                </label>
                <input
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Örn: Urla İskelesi"
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Kategori
                </label>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as PlaceCategory)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                >
                  {PLACE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Gidiş Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Bu Duraktan Kısa Not
              </label>
              <textarea
                rows={2}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Örn: Gün batımında yürüyüp dondurma yediğimiz akşam."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>

            {draftLatLng ? (
              <p className="text-[11px] font-mono text-[#E2BF6B]">
                Seçili koordinat: {draftLatLng.lat.toFixed(4)}, {draftLatLng.lng.toFixed(4)}
              </p>
            ) : (
              <p className="text-[11px] text-zinc-500">
                Henüz haritada bir nokta seçilmedi.
              </p>
            )}

            {formError && <p className="text-xs text-rose-400">{formError}</p>}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Haritaya Sabitle</span>
            </button>
          </form>
        </div>
        )}
      </div>

      {/* Saved Places Filter & Directory */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9F1239] text-white'
                      : 'bg-[#141316] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#141316] px-2.5 min-h-[38px]">
              <Calendar className="w-3.5 h-3.5 text-[#E2BF6B] shrink-0" aria-hidden="true" />
              <select
                aria-label="Haritada yıla göre filtrele"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-1.5 pr-1 cursor-pointer"
              >
                <option value="Tümü" className="bg-[#141316]">
                  Tüm Yıllar
                </option>
                {availableYears.map((y) => (
                  <option key={y} value={y} className="bg-[#141316]">
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#141316] px-2.5 min-h-[38px]">
              <MapPin className="w-3.5 h-3.5 text-[#E2BF6B] shrink-0" aria-hidden="true" />
              <select
                aria-label="Haritada yere göre filtrele"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="bg-transparent text-xs text-[#F5F2EB] focus:outline-none py-1.5 pr-1 cursor-pointer max-w-[160px]"
              >
                <option value="Tümü" className="bg-[#141316]">
                  Tüm Yerler
                </option>
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc} className="bg-[#141316]">
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Haritada tarihe göre sırala"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="rounded-lg border border-zinc-800 bg-[#141316] px-3 py-2 min-h-[38px] text-xs text-[#F5F2EB] focus:outline-none cursor-pointer"
            >
              <option value="newest" className="bg-[#141316]">
                Yeniden Eskiye
              </option>
              <option value="oldest" className="bg-[#141316]">
                Eskiden Yeniye
              </option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Tümü');
                  setSelectedYear('Tümü');
                  setSelectedLocation('Tümü');
                  setSortOrder('newest');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs text-zinc-300 hover:text-[#F5F2EB] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Temizle</span>
              </button>
            )}
          </div>
        </div>

        {filteredPlaces.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-8 text-center">
            <p className="font-serif text-2xl text-[#F5F2EB]">
              {places.length === 0 ? 'Haritada henüz pin yok' : 'Bu filtreye uygun durak bulunamadı'}
            </p>
            <p className="text-sm text-zinc-400 mt-1.5">
              {places.length === 0
                ? 'Yukarıdaki arama kutusundan şehir arayın veya haritaya tıklayarak ilk durağınızı ekleyin.'
                : 'Tarih, yer veya kategori filtresini değiştirerek diğer durakları görebilirsiniz.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlaces.map((place) => (
              <div
                key={place.id}
                className={`rounded-xl border p-4 bg-[#141316] flex flex-col justify-between gap-3 transition-colors ${
                  selectedPlace?.id === place.id
                    ? 'border-[#E2BF6B]/70'
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-wider text-[#E2BF6B] font-medium">
                      {place.category}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePlace(place.id);
                          if (selectedPlace?.id === place.id) setSelectedPlace(null);
                        }}
                        aria-label={`${place.name} durağını sil`}
                        className="inline-flex items-center justify-center w-8 h-8 -mr-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleFocusPlace(place)}
                    className="text-left w-full cursor-pointer group"
                  >
                    <h5 className="font-serif text-xl font-semibold text-[#F5F2EB] group-hover:text-[#E2BF6B] transition-colors">
                      {place.name}
                    </h5>
                    <p className="text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
                      {[place.city, place.country].filter(Boolean).join(', ') || 'Özel Konum'} ·{' '}
                      {formatTurkishDate(place.visitDate)}
                    </p>
                  </button>

                  {place.note && (
                    <p className="text-xs text-zinc-300 leading-relaxed pt-1">{place.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StaticMapFallback({ places }: { places: VisitedPlace[] }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedPlace, setSelectedPlace] = useState<VisitedPlace | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const clampZoom = (value: number) => Math.min(3.5, Math.max(1, value));

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
    event.preventDefault();
    setZoom((current) => clampZoom(current + (event.deltaY < 0 ? 0.25 : -0.25)));
  }

  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  return (
    <div
      className="relative h-[420px] sm:h-[480px] w-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#111216] select-none"
      onWheel={handleWheel}
      onPointerDown={(event) => {
        dragStartRef.current = {
          x: event.clientX,
          y: event.clientY,
          panX: pan.x,
          panY: pan.y,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = dragStartRef.current;
        if (!start) return;
        setPan({
          x: start.panX + event.clientX - start.x,
          y: start.panY + event.clientY - start.y,
        });
      }}
      onPointerUp={() => {
        dragStartRef.current = null;
      }}
      onPointerCancel={() => {
        dragStartRef.current = null;
      }}
    >
      <div
        className="absolute inset-0 origin-center transition-transform duration-75"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <img
          src="/assets/dunya-haritasi.svg"
          alt="Dünya haritası"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {places.map((place) => {
          const left = ((place.lng + 180) / 360) * 100;
          const top = ((90 - place.lat) / 180) * 100;
          return (
            <button
              key={place.id}
              type="button"
              aria-label={`${place.name} konumunu göster`}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedPlace(place);
              }}
              className="absolute w-7 h-7 -ml-3.5 -mt-7 cursor-pointer"
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              <span className="block w-5 h-5 mx-auto rotate-45 rounded-full rounded-bl-sm bg-[#9F1239] border-2 border-[#E2BF6B] shadow-lg" />
            </button>
          );
        })}
      </div>

      <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setZoom((current) => clampZoom(current + 0.25))}
          className="w-10 h-10 rounded-lg border border-zinc-700 bg-[#141316]/95 text-[#F5F2EB] text-xl"
          aria-label="Haritada yakınlaştır"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setZoom((current) => clampZoom(current - 0.25))}
          className="w-10 h-10 rounded-lg border border-zinc-700 bg-[#141316]/95 text-[#F5F2EB] text-xl"
          aria-label="Haritada uzaklaştır"
        >
          -
        </button>
        <button
          type="button"
          onClick={resetView}
          className="w-10 h-10 rounded-lg border border-zinc-700 bg-[#141316]/95 text-[#E2BF6B] text-xs"
          aria-label="Harita görünümünü sıfırla"
        >
          1:1
        </button>
      </div>

      {selectedPlace && (
        <div className="absolute left-3 bottom-3 z-20 max-w-[280px] rounded-xl border border-zinc-700 bg-[#141316]/95 p-4 shadow-2xl">
          <p className="text-[11px] uppercase tracking-wider text-[#E2BF6B]">{selectedPlace.category}</p>
          <p className="font-serif text-lg font-semibold text-[#F5F2EB] mt-0.5">{selectedPlace.name}</p>
          <p className="text-xs text-zinc-400 mt-1">
            {[selectedPlace.city, selectedPlace.country].filter(Boolean).join(', ')}
          </p>
          {selectedPlace.note && (
            <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{selectedPlace.note}</p>
          )}
          <button
            type="button"
            onClick={() => setSelectedPlace(null)}
            className="mt-3 text-xs text-zinc-400 hover:text-zinc-200"
          >
            Kapat
          </button>
        </div>
      )}
    </div>
  );
}

function VisitedMapOfflineDirectory({
  places,
  canEdit,
  onDeletePlace,
  isOffline,
}: VisitedMapTabProps & { isOffline: boolean }) {
  const [selectedCategory, setSelectedCategory] = useState<'Tümü' | PlaceCategory>('Tümü');
  const [selectedYear, setSelectedYear] = useState<string>('Tümü');
  const [selectedLocation, setSelectedLocation] = useState<string>('Tümü');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const p of places) {
      const y = p.visitDate?.slice(0, 4);
      if (y && /^\d{4}$/.test(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [places]);

  const availableLocations = useMemo(() => {
    const locs = new Set<string>();
    for (const p of places) {
      const label = (p.city || p.name || '').trim();
      if (label) locs.add(label);
    }
    return Array.from(locs).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [places]);

  const filteredPlaces = useMemo(() => {
    const list = places.filter((p) => {
      if (selectedCategory !== 'Tümü' && p.category !== selectedCategory) return false;
      if (selectedYear !== 'Tümü' && !p.visitDate.startsWith(selectedYear)) return false;
      if (selectedLocation !== 'Tümü') {
        const placeLabel = (p.city || p.name || '').trim().toLocaleLowerCase('tr-TR');
        const placeName = p.name.trim().toLocaleLowerCase('tr-TR');
        const target = selectedLocation.toLocaleLowerCase('tr-TR');
        if (placeLabel !== target && placeName !== target) return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? b.visitDate.localeCompare(a.visitDate)
        : a.visitDate.localeCompare(b.visitDate)
    );
  }, [places, selectedCategory, selectedYear, selectedLocation, sortOrder]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#E2BF6B] font-medium">
            {isOffline ? (
              <WifiOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Globe2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isOffline ? 'Çevrimdışı Konum Arşivi' : 'Kalıcı Dünya Haritası'}</span>
          </p>
          <p className="font-serif text-2xl text-[#F5F2EB]">
            Kayıtlı Duraklarınız Cihazınızda Hazır
          </p>
          <p className="text-sm text-zinc-400">
            {isOffline
              ? 'İnternet yokken harita karoları yüklenemez, ancak kayıtlı tüm şehir ve durak listesini aşağıda tarih ve konuma göre inceleyebilirsiniz.'
              : 'Google Earth 3D uydu görünümü için VITE_GOOGLE_MAPS_API_KEY ayarlı olmalı; bu görünümde kayıtlı duraklar doğrudan haritaya işaretlenir.'}
          </p>
        </div>
        <div className="text-xs font-mono text-zinc-300 shrink-0">
          {places.length} Kayıtlı Durak
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#9F1239] text-white'
                  : 'bg-[#141316] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Haritada yıla göre filtrele"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#141316] px-3 py-2 min-h-[38px] text-xs text-[#F5F2EB]"
          >
            <option value="Tümü">Tüm Yıllar</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Haritada yere göre filtrele"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#141316] px-3 py-2 min-h-[38px] text-xs text-[#F5F2EB] max-w-[170px]"
          >
            <option value="Tümü">Tüm Yerler</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label="Haritada tarihe göre sırala"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="rounded-lg border border-zinc-800 bg-[#141316] px-3 py-2 min-h-[38px] text-xs text-[#F5F2EB]"
          >
            <option value="newest">Yeniden Eskiye</option>
            <option value="oldest">Eskiden Yeniye</option>
          </select>
        </div>
      </div>

      {filteredPlaces.length > 0 && (
        <StaticMapFallback places={filteredPlaces} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlaces.map((place) => (
          <div
            key={place.id}
            className="rounded-xl border border-zinc-800 p-4 bg-[#141316] flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#E2BF6B] font-medium">
                {place.category}
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onDeletePlace(place.id)}
                  aria-label={`${place.name} durağını sil`}
                  className="inline-flex items-center justify-center w-8 h-8 -mr-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <h5 className="font-serif text-xl font-semibold text-[#F5F2EB]">{place.name}</h5>
            <p className="text-xs text-zinc-400 font-mono tabular-nums">
              {[place.city, place.country].filter(Boolean).join(', ') || 'Özel Konum'} ·{' '}
              {formatTurkishDate(place.visitDate)}
            </p>
            {place.note && <p className="text-xs text-zinc-300 leading-relaxed pt-1">{place.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function VisitedMapTab(props: VisitedMapTabProps) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  if (MAPS_API_KEY && isOnline) {
    return <VisitedMapContent {...props} />;
  }
  return <VisitedMapOfflineDirectory {...props} isOffline={!isOnline} />;
}
