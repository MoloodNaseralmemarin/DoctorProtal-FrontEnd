const PERSIAN_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

/** Formats an ISO date as a Persian calendar date (e.g. `۲۱ آذر ۱۴۰۵`). */
export function formatPersianDate(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return PERSIAN_DATE_FORMATTER.format(date);
}

/** Estimates reading time from plain/rich text at ~200 words per minute. */
export function estimateReadingTimeMinutes(...values: Array<string | null | undefined>): number {
  const words = values
    .filter((value): value is string => Boolean(value))
    .join(' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(words / 200));
}
