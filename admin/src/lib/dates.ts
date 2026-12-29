const TIME_ZONE = 'Africa/Cairo';

const dateFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: TIME_ZONE,
  dateStyle: 'medium',
});
const dateTimeFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  timeZone: TIME_ZONE,
  dateStyle: 'medium',
  timeStyle: 'short',
});
const isoDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatDate(value: Date): string {
  return dateFormat.format(value);
}

export function formatDateTime(value: Date): string {
  return dateTimeFormat.format(value);
}

/** Today in Egypt as 'YYYY-MM-DD'. */
export function today(): string {
  return isoDateFormat.format(new Date());
}

export function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export const DATE_RANGES = {
  all: 'كل الأوقات',
  today: 'اليوم',
  yesterday: 'أمس',
  '7d': 'آخر 7 أيام',
  '30d': 'آخر 30 يوم',
  month: 'هذا الشهر',
  custom: 'فترة محددة',
} as const;

export type DateRange = keyof typeof DATE_RANGES;

/** First and last day of a range, both included. Null means no limit. */
export function resolveRange(
  range: DateRange,
  from: string | null = null,
  to: string | null = null,
): { from: string | null; to: string | null } {
  const now = today();
  switch (range) {
    case 'all':
      return { from: null, to: null };
    case 'today':
      return { from: now, to: now };
    case 'yesterday':
      return { from: addDays(now, -1), to: addDays(now, -1) };
    case '7d':
      return { from: addDays(now, -6), to: now };
    case '30d':
      return { from: addDays(now, -29), to: now };
    case 'month':
      return { from: `${now.slice(0, 7)}-01`, to: now };
    case 'custom':
      return { from, to };
  }
}
