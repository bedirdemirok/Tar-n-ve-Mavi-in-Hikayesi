import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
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
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

interface PlaceMarkerProps {
  place: VisitedPlace;
  isSelected: boolean;
  canEdit: boolean;
  onSelect: (place: VisitedPlace) => void;
  onCloseInfo: () => void;
  onDelete: (id: string) => void;
}

interface LeafletMap {
  fitBounds: (bounds: Array<[number, number]>, options?: { padding: [number, number]; maxZoom?: number }) => void;
  setView: (center: [number, number], zoom: number) => void;
  remove: () => void;
}

interface LeafletMarker {
  bindPopup: (html: string) => LeafletMarker;
  addTo: (map: LeafletMap) => LeafletMarker;
  on: (event: string, callback: () => void) => LeafletMarker;
  remove: () => void;
}

interface LeafletInstance {
  map: (element: HTMLDivElement, options?: { scrollWheelZoom?: boolean }) => LeafletMap;
  tileLayer: (url: string, options: { attribution: string; maxZoom: number }) => {
    addTo: (map: LeafletMap) => unknown;
  };
  marker: (
    position: [number, number],
    options?: {
      icon: {
        options: unknown;
      };
    }
  ) => LeafletMarker;
  divIcon: (options: { className: string; html: string; iconSize: [number, number]; iconAnchor: [number, number] }) => {
    options: unknown;
  };
  latLngBounds: (points: Array<[number, number]>) => unknown;
}

declare global {
  interface Window {
    L?: LeafletInstance;
  }
}

function PlaceMarker({
  place,
  isSelected,
  canEdit,
  onSelect,
  onCloseInfo,
  onDelete,
}: PlaceMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={isSelected ? '#E2BF6B' : '#9F1239'}
          borderColor={isSelected ? '#9F1239' : '#E2BF6B'}
          glyphColor={isSelected ? '#09090B' : '#F5F2EB'}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onCloseInfo}>
          <div className="bg-[#121113] text-[#F5F2EB] p-2 rounded-lg space-y-1.5 min-w-[190px]">
            <p className="text-[11px] uppercase tracking-wider text-[#E2BF6B] font-medium">
              {place.category}
            </p>
            <h4 className="font-serif text-lg font-semibold text-[#F5F2EB] leading-snug">
              {place.name}
            </h4>
            <p className="text-xs text-zinc-400">
              {[place.city, place.country].filter(Boolean).join(', ') || 'Özel Konum'} ·{' '}
              {formatTurkishDate(place.visitDate)}
            </p>
            {place.note && (
              <p className="text-xs text-zinc-300 leading-relaxed pt-1 border-t border-zinc-800">
                {place.note}
              </p>
            )}
            {canEdit && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onDelete(place.id)}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Pini Kaldır</span>
                </button>
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function VisitedMapContent({
  places,
  canEdit,
  onAddPlace,
  onDeletePlace,
}: VisitedMapTabProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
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

    if (filteredPlaces.length === 1) {
      const place = filteredPlaces[0];
      map.panTo({ lat: place.lat, lng: place.lng });
      map.setZoom(place.category === 'Şehir' ? 12 : 14);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    for (const place of filteredPlaces) {
      bounds.extend({ lat: place.lat, lng: place.lng });
    }
    map.fitBounds(bounds, 55);
  }, [map, filteredPlaces]);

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
            map.fitBounds(place.viewport);
          } else {
            map.panTo({ lat, lng });
            map.setZoom(12);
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
    (ev: MapMouseEvent) => {
      if (!canEdit || !ev.detail.latLng) return;
      setFormError('');
      setDraftLatLng({
        lat: Number(ev.detail.latLng.lat.toFixed(6)),
        lng: Number(ev.detail.latLng.lng.toFixed(6)),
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
      map.panTo({ lat: place.lat, lng: place.lng });
      map.setZoom(place.category === 'Şehir' ? 10 : 14);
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
          <div className="h-[420px] sm:h-[480px] w-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#0A090B]">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              colorScheme="DARK"
              defaultCenter={{ lat: 39.2, lng: 32.5 }}
              defaultZoom={5}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              onClick={canEdit ? handleMapClick : undefined}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {filteredPlaces.map((place) => (
                <PlaceMarker
                  key={place.id}
                  place={place}
                  isSelected={selectedPlace?.id === place.id}
                  canEdit={canEdit}
                  onSelect={setSelectedPlace}
                  onCloseInfo={() => setSelectedPlace(null)}
                  onDelete={(id) => {
                    onDeletePlace(id);
                    if (selectedPlace?.id === id) setSelectedPlace(null);
                  }}
                />
              ))}

              {canEdit && draftLatLng && (
                <AdvancedMarker position={draftLatLng} title="Seçilen Yeni Konum">
                  <Pin background="#E2BF6B" borderColor="#09090B" glyphColor="#09090B" />
                </AdvancedMarker>
              )}
            </GoogleMap>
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

function OpenStreetMapFallback({
  places,
}: {
  places: VisitedPlace[];
}) {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRefs = useRef<LeafletMarker[]>([]);

  useEffect(() => {
    if (!document.querySelector('link[data-leaflet-css]')) {
      const leafletCss = document.createElement('link');
      leafletCss.rel = 'stylesheet';
      leafletCss.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      leafletCss.dataset.leafletCss = 'true';
      document.head.appendChild(leafletCss);
    }

    let cancelled = false;

    async function loadLeaflet(): Promise<void> {
      if (window.L) return;

      await new Promise<void>((resolve, reject) => {
        const existingScript = document.querySelector<HTMLScriptElement>('script[data-leaflet-js]');
        if (existingScript) {
          existingScript.addEventListener('load', () => resolve(), { once: true });
          existingScript.addEventListener('error', () => reject(new Error('Leaflet yüklenemedi')), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.dataset.leafletJs = 'true';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Leaflet yüklenemedi'));
        document.body.appendChild(script);
      });
    }

    void loadLeaflet()
      .then(() => {
        if (cancelled || !window.L || !mapElementRef.current) return;

        const validPlaces = places.filter(
          (place) => Number.isFinite(place.lat) && Number.isFinite(place.lng)
        );

        if (!mapRef.current) {
          mapRef.current = window.L.map(mapElementRef.current, {
            scrollWheelZoom: true,
          });
        }

        const map = mapRef.current;
        markerRefs.current.forEach((marker) => marker.remove());
        markerRefs.current = [];

        const tileContainer = mapElementRef.current.querySelector('.leaflet-tile-pane');
        if (!tileContainer) {
          window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap katkıda bulunanlar',
            maxZoom: 19,
          }).addTo(map);
        }

        markerRefs.current = validPlaces.map((place) => {
          const icon = window.L!.divIcon({
            className: '',
            html: '<div style="width:18px;height:18px;border-radius:50% 50% 50% 0;background:#9F1239;border:3px solid #E2BF6B;transform:rotate(-45deg);box-shadow:0 4px 12px rgba(0,0,0,.55)"><div style=\"width:4px;height:4px;border-radius:50%;background:#F5F2EB;position:absolute;left:4px;top:4px\"></div></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 18],
          });

          const popup = [
            `<strong style="color:#1b1b1b">${place.name}</strong>`,
            place.city ? `<br><span style="color:#52525b">${place.city}${place.country ? `, ${place.country}` : ''}</span>` : '',
            place.visitDate ? `<br><span style="color:#52525b">${formatTurkishDate(place.visitDate)}</span>` : '',
          ].join('');

          return window.L!.marker([place.lat, place.lng], { icon }).bindPopup(popup).addTo(map);
        });

        if (validPlaces.length === 1) {
          map.setView([validPlaces[0].lat, validPlaces[0].lng], 13);
        } else if (validPlaces.length > 1) {
          map.fitBounds(
            validPlaces.map((place) => [place.lat, place.lng] as [number, number]),
            { padding: [45, 45], maxZoom: 12 }
          );
        } else {
          map.setView([39.2, 32.5], 5);
        }

      })
      .catch(() => {
        // Tile map remains unavailable, but the location cards below still show every place.
      });

    return () => {
      cancelled = true;
    };
  }, [places]);

  useEffect(() => {
    return () => {
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div className="h-[420px] sm:h-[480px] w-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#0A090B]">
      <div ref={mapElementRef} className="w-full h-full" />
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
            <span>{isOffline ? 'Çevrimdışı Konum Arşivi' : 'Açık Harita Görünümü'}</span>
          </p>
          <p className="font-serif text-2xl text-[#F5F2EB]">
            Kayıtlı Duraklarınız Cihazınızda Hazır
          </p>
          <p className="text-sm text-zinc-400">
            {isOffline
              ? 'İnternet yokken harita karoları yüklenemez, ancak kayıtlı tüm şehir ve durak listesini aşağıda tarih ve konuma göre inceleyebilirsiniz.'
              : 'Google Haritalar API anahtarı bulunmadığında kayıtlı duraklar ücretsiz OpenStreetMap üzerinde gösterilir.'}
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

      {!isOffline && filteredPlaces.length > 0 && (
        <OpenStreetMapFallback places={filteredPlaces} />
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

  if (!MAPS_API_KEY || !isOnline) {
    return <VisitedMapOfflineDirectory {...props} isOffline={!isOnline} />;
  }

  return <VisitedMapContent {...props} />;
}
