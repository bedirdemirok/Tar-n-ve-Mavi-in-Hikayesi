import { Calendar, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Milestone } from '../types';
import { formatTurkishDate, getMilestoneCountdown } from '../utils/date';

interface MilestonesSectionProps {
  milestones: Milestone[];
  canEdit: boolean;
  onAddMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  onDeleteMilestone: (id: string) => void;
}

export function MilestonesSection({
  milestones,
  canEdit,
  onAddMilestone,
  onDeleteMilestone,
}: MilestonesSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [recurringYearly, setRecurringYearly] = useState(true);

  const sortedMilestones = [...milestones]
    .map((m) => ({
      ...m,
      countdown: getMilestoneCountdown(m.date, m.recurringYearly),
    }))
    .sort((a, b) => a.countdown.daysRemaining - b.countdown.daysRemaining);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit || !title.trim() || !date) return;
    onAddMilestone({
      title: title.trim(),
      date,
      note: note.trim(),
      recurringYearly,
    });
    setTitle('');
    setDate('');
    setNote('');
    setRecurringYearly(true);
    setShowForm(false);
  }

  return (
    <div id="ozel-gunler" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
            Özel Günler ve Dönüm Noktaları
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            Yıldönümleri, doğum günleri ve sizin için anlam taşıyan tüm tarihler için otomatik geri sayım.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showForm ? 'Formu Kapat' : 'Özel Gün Ekle'}</span>
          </button>
        )}
      </div>

      {canEdit && showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Başlık
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: İlk Tatilimiz"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Tarih
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] focus:outline-none focus:border-[#9F1239]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Kısa Not
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Örn: Küçük bir kutlama planı"
                className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg bg-[#0A090B] border border-zinc-800 text-sm text-[#F5F2EB] placeholder:text-zinc-500 focus:outline-none focus:border-[#9F1239]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={recurringYearly}
                onChange={(e) => setRecurringYearly(e.target.checked)}
                className="w-4 h-4 accent-[#9F1239] rounded"
              />
              <span>Her yıl tekrarlansın (yıldönümü / doğum günü)</span>
            </label>

            <button
              type="submit"
              className="px-5 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer"
            >
              Kaydet
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sortedMilestones.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-zinc-800 bg-[#141316] p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#E2BF6B] font-medium">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.countdown.label}</span>
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onDeleteMilestone(item.id)}
                    aria-label={`${item.title} kaydını sil`}
                    className="inline-flex items-center justify-center w-9 h-9 -mr-2 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <h4 className="font-serif text-2xl font-semibold text-[#F5F2EB] mb-1.5">
                {item.title}
              </h4>
              <p className="text-xs text-zinc-400 font-mono tabular-nums mb-3">
                {formatTurkishDate(item.date)}
                {item.recurringYearly ? ' · Her yıl' : ''}
              </p>

              {item.note && (
                <p className="text-sm text-zinc-300 leading-relaxed">{item.note}</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
