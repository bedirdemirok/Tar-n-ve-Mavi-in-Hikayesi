export function formatTurkishDate(isoDate: string): string {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTurkishMonthYear(isoDate: string): string {
  if (!isoDate) return '';
  const [year, month] = isoDate.split('-').map(Number);
  if (!year || !month) return isoDate;
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('tr-TR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntil(targetIso: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  if (!ty || !tm || !td) return 0;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMidnight = new Date(ty, tm - 1, td);
  return Math.round((targetMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
}

export function isCapsuleUnlocked(_unlockDateIso?: string): boolean {
  return true;
}

export function getMilestoneCountdown(
  dateIso: string,
  recurringYearly: boolean
): { daysRemaining: number; nextDateIso: string; label: string } {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) {
    return { daysRemaining: 0, nextDateIso: dateIso, label: 'Tarih belirtilmedi' };
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!recurringYearly) {
    const target = new Date(y, m - 1, d);
    const diff = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return { daysRemaining: 0, nextDateIso: dateIso, label: 'Bugün' };
    if (diff > 0) return { daysRemaining: diff, nextDateIso: dateIso, label: `${diff} gün kaldı` };
    return { daysRemaining: diff, nextDateIso: dateIso, label: `${Math.abs(diff)} gün önce` };
  }

  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < today) {
    next = new Date(today.getFullYear() + 1, m - 1, d);
  }
  const diff = Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const nextIso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
    next.getDate()
  ).padStart(2, '0')}`;

  if (diff === 0) return { daysRemaining: 0, nextDateIso: nextIso, label: 'Bugün' };
  return { daysRemaining: diff, nextDateIso: nextIso, label: `${diff} gün kaldı` };
}
