import { Check, Plus, Shuffle, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { BucketCategory, BucketItem } from '../types';

interface BucketListSectionProps {
  items: BucketItem[];
  canEdit: boolean;
  onAddItem: (item: Omit<BucketItem, 'id' | 'createdAt' | 'completed'>) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

type CategoryFilter = 'Tümü' | BucketCategory;

const CATEGORIES: BucketCategory[] = [
  'Buluşma Fikirleri',
  'Gezilecek Yerler',
  'Film & Dizi',
  'Ortak Hedefler',
];

const FILTERS: CategoryFilter[] = ['Tümü', ...CATEGORIES];

export function BucketListSection({
  items,
  canEdit,
  onAddItem,
  onToggleItem,
  onDeleteItem,
}: BucketListSectionProps) {
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('Tümü');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BucketCategory>('Buluşma Fikirleri');
  const [note, setNote] = useState('');
  const [pickedItemId, setPickedItemId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const list =
      activeFilter === 'Tümü'
        ? items
        : items.filter((item) => item.category === activeFilter);
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [items, activeFilter]);

  const completedCount = items.filter((i) => i.completed).length;
  const pendingInScope = filteredItems.filter((i) => !i.completed);
  const pickedItem = items.find((i) => i.id === pickedItemId && !i.completed) || null;

  function handlePickRandom() {
    const pool = pendingInScope.length > 0 ? pendingInScope : items.filter((i) => !i.completed);
    if (pool.length === 0) return;
    if (pool.length === 1) {
      setPickedItemId(pool[0].id);
      return;
    }
    const candidates = pool.filter((i) => i.id !== pickedItemId);
    const random = candidates[Math.floor(Math.random() * candidates.length)];
    setPickedItemId(random.id);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !title.trim()) return;
    onAddItem({
      title: title.trim(),
      category,
      note: note.trim() || undefined,
    });
    setTitle('');
    setNote('');
    setShowForm(false);
  }

  return (
    <section id="ortak-liste" className="py-12 sm:py-16 border-t border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tracking-tight">
              03. Ortak Hayal ve Buluşma Listesi
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-xl">
              Birlikte gidilecek şehirler, izlenecek filmler ve sıradaki buluşma fikirleriniz. Kararsız kaldığınızda rastgele bir plan seçebilirsiniz.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePickRandom}
              disabled={items.every((i) => i.completed)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#141316] text-zinc-200 text-sm font-medium hover:bg-zinc-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rastgele Plan Seç</span>
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{showForm ? 'Formu Kapat' : 'Yeni Plan Ekle'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter & Progress Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-zinc-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#9F1239] text-white'
                      : 'bg-[#121113] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB] hover:border-zinc-700'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-zinc-400 font-mono tabular-nums shrink-0">
            {items.length} plandan {completedCount} tanesi tamamlandı ·{' '}
            {items.length - completedCount} bekliyor
          </p>
        </div>

        {/* Random Date Picker Spotlight */}
        {pickedItem && (
          <div className="mb-8 rounded-2xl border border-[#9F1239]/60 bg-[#171115] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#E2BF6B] mb-1">
                Sıradaki Öneri · {pickedItem.category}
              </p>
              <h3 className="font-serif text-2xl font-semibold text-[#F5F2EB]">
                {pickedItem.title}
              </h3>
              {pickedItem.note && (
                <p className="text-sm text-zinc-300 mt-1">{pickedItem.note}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleItem(pickedItem.id);
                    setPickedItemId(null);
                  }}
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Tamamlandı İşaretle
                </button>
              )}
              <button
                type="button"
                onClick={handlePickRandom}
                className="px-4 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#141316] text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Başka Seç
              </button>
            </div>
          </div>
        )}

        {/* Inline Add Form */}
        {canEdit && showForm && (
          <form
            onSubmit={handleSubmit}
            className="mb-8 rounded-2xl border border-zinc-800 bg-[#121113] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Plan veya Hayal
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: Boğaz’da sabah kahvaltısı veya Karadeniz turu"
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BucketCategory)}
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1">
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Küçük Not (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Örn: İlkbaharda mutlaka yapalım"
                  className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors shrink-0 cursor-pointer"
              >
                Listeye Ekle
              </button>
            </div>
          </form>
        )}

        {/* Checklist Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#121113] p-10 text-center">
            <p className="font-serif text-2xl text-[#F5F2EB] mb-2">
              Bu kategoride henüz plan yok
            </p>
            <p className="text-sm text-zinc-400">
              Yeni bir buluşma fikri veya ortak hedef ekleyerek listeyi büyütebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 flex items-start justify-between gap-4 transition-colors ${
                  item.completed
                    ? 'border-zinc-800/70 bg-[#0D0C0E]'
                    : 'border-zinc-800 bg-[#121113] hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() => onToggleItem(item.id)}
                      aria-label={
                        item.completed
                          ? `${item.title} tamamlanmadı olarak işaretle`
                          : `${item.title} tamamlandı olarak işaretle`
                      }
                      aria-pressed={item.completed}
                      className={`mt-0.5 inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                        item.completed
                          ? 'bg-[#9F1239] border-[#9F1239] text-white'
                          : 'bg-[#0A090B] border-zinc-700 text-transparent hover:border-[#9F1239]'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 ${
                        item.completed
                          ? 'bg-[#9F1239]/80 border-[#9F1239] text-white'
                          : 'bg-[#0A090B] border-zinc-800 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </span>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs text-zinc-400 mb-1">
                      {item.category} · {item.completed ? 'Tamamlandı' : 'Planlanıyor'}
                    </p>
                    <h3
                      className={`font-serif text-xl font-semibold leading-snug ${
                        item.completed ? 'line-through text-zinc-500' : 'text-[#F5F2EB]'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {item.note && (
                      <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                        {item.note}
                      </p>
                    )}
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`${item.title} maddesini sil`}
                    className="inline-flex items-center justify-center w-10 h-10 -mr-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
