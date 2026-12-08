import { Check, HeartHandshake, Pencil, Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { WeddingCategory, WeddingTask } from '../types';

interface WeddingChecklistModalProps {
  isOpen: boolean;
  tasks: WeddingTask[];
  canEdit: boolean;
  onClose: () => void;
  onAddTask: (task: Omit<WeddingTask, 'id' | 'createdAt' | 'completed'>) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (id: string, data: Pick<WeddingTask, 'title' | 'category' | 'note'>) => void;
  onDeleteTask: (id: string) => void;
}

type FilterOption = 'Tümü' | WeddingCategory;

const CATEGORIES: WeddingCategory[] = [
  'Söz & Nişan',
  'Nikah & Evraklar',
  'Ev & Eşya',
  'Düğün & Davet',
  'Balayı & Diğer',
];

const FILTERS: FilterOption[] = ['Tümü', ...CATEGORIES];

export function WeddingChecklistModal({
  isOpen,
  tasks,
  canEdit,
  onClose,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
}: WeddingChecklistModalProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('Tümü');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<WeddingCategory>('Söz & Nişan');
  const [newNote, setNewNote] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<WeddingCategory>('Söz & Nişan');
  const [editNote, setEditNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = useMemo(() => {
    const list =
      activeFilter === 'Tümü' ? tasks : tasks.filter((t) => t.category === activeFilter);
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [tasks, activeFilter]);

  if (!isOpen) return null;

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !newTitle.trim()) return;
    onAddTask({
      title: newTitle.trim(),
      category: newCategory,
      note: newNote.trim() || undefined,
    });
    setNewTitle('');
    setNewNote('');
    setShowAddForm(false);
  }

  function startEditing(task: WeddingTask) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditCategory(task.category);
    setEditNote(task.note || '');
  }

  function handleEditSubmit(e: FormEvent, id: string) {
    e.preventDefault();
    if (!canEdit || !editTitle.trim()) return;
    onUpdateTask(id, {
      title: editTitle.trim(),
      category: editCategory,
      note: editNote.trim() || undefined,
    });
    setEditingId(null);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wedding-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#121113] border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#121113]/95 backdrop-blur border-b border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#9F1239]/20 border border-[#9F1239]/40 flex items-center justify-center text-[#E2BF6B] shrink-0">
              <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="wedding-modal-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB] truncate"
              >
                Evlilik Hazırlık Listesi
              </h2>
              <p className="text-xs text-zinc-400 font-mono tabular-nums">
                {completedCount}/{tasks.length} adım tamamlandı · %{progressPercent} hazır
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showAddForm ? 'Formu Kapat' : 'Madde Ekle'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Progress Bar */}
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300">
                {canEdit
                  ? 'Söz, nişan, nikâh ve yeni ev sürecindeki tüm adımları zamanla buradan düzenleyebilirsin.'
                  : 'Söz, nişan, nikâh ve yeni ev hazırlık listesi (salt okunur görünüm).'}
              </span>
              <span className="font-mono tabular-nums text-[#E2BF6B] font-medium shrink-0 ml-3">
                %{progressPercent}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full bg-[#9F1239] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Add Task Form (Owner Only) */}
          {canEdit && showAddForm && (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-xl border border-zinc-800 bg-[#161418] p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Yapılacak Madde
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Örn: Gelin çiçeği ve araç süsleme siparişi"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Aşama / Kategori
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as WeddingCategory)}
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

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Detay / Not (İsteğe Bağlı)
                  </label>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Örn: Mayıs ayı sonuna kadar netleştirilecek"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] shrink-0 cursor-pointer"
                >
                  Listeye Ekle
                </button>
              </div>
            </form>
          )}

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-zinc-800">
            {FILTERS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#9F1239] text-white'
                      : 'bg-[#0A090B] border border-zinc-800 text-zinc-400 hover:text-[#F5F2EB]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          {/* Checklist Items */}
          {filteredTasks.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-8 text-center">
              <p className="font-serif text-xl text-[#F5F2EB]">Bu aşamada madde bulunmuyor</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((task) => {
                const isEditing = editingId === task.id && canEdit;

                if (isEditing) {
                  return (
                    <form
                      key={task.id}
                      onSubmit={(e) => handleEditSubmit(e, task.id)}
                      className="rounded-xl border border-[#E2BF6B]/40 bg-[#161418] p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="sm:col-span-2 px-3 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                        />
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as WeddingCategory)}
                          className="px-3 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="Not ekleyin..."
                        className="w-full px-3 py-2 min-h-[40px] rounded-lg bg-[#0A090B] border border-zinc-800 text-xs text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3.5 py-2 rounded-lg border border-zinc-700 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#9F1239] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
                        >
                          Kaydet
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <article
                    key={task.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-4 transition-colors ${
                      task.completed
                        ? 'border-zinc-800/60 bg-[#0D0C0E]'
                        : 'border-zinc-800 bg-[#141316]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={
                            task.completed
                              ? `${task.title} tamamlanmadı olarak işaretle`
                              : `${task.title} tamamlandı olarak işaretle`
                          }
                          aria-pressed={task.completed}
                          className={`mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                            task.completed
                              ? 'bg-[#9F1239] border-[#9F1239] text-white'
                              : 'bg-[#0A090B] border-zinc-700 text-transparent hover:border-[#9F1239]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border shrink-0 ${
                            task.completed
                              ? 'bg-[#9F1239]/80 border-[#9F1239] text-white'
                              : 'bg-[#0A090B] border-zinc-800 text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </span>
                      )}

                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-[#E2BF6B] font-medium mb-0.5">
                          {task.category} · {task.completed ? 'Tamamlandı' : 'Yapılacak'}
                        </p>
                        <h3
                          className={`font-serif text-lg sm:text-xl font-semibold leading-snug ${
                            task.completed ? 'line-through text-zinc-500' : 'text-[#F5F2EB]'
                          }`}
                        >
                          {task.title}
                        </h3>
                        {task.note && (
                          <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                            {task.note}
                          </p>
                        )}
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditing(task)}
                          aria-label={`${task.title} maddesini düzenle`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-400 hover:text-[#E2BF6B] hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`${task.title} maddesini sil`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
