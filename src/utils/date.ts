const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  if (typeof dateStr !== 'string') {
    return null;
  }
  const trimmed = dateStr.trim();
  if (!DATE_REGEX.test(trimmed)) {
    return null;
  }
  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (year < 2000 || year > 2100) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  // Use noon local time so DST transitions at 00:00 never shift the calendar day
  const candidate = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

export function isValidStudyDate(dateStr: string, todayStr: string = getTodayDateString()): {
  valid: boolean;
  error?: string;
} {
  if (!dateStr || !dateStr.trim()) {
    return { valid: false, error: 'Study date is required.' };
  }
  const parsed = parseLocalDate(dateStr.trim());
  if (!parsed) {
    return { valid: false, error: 'Please enter a valid calendar date (YYYY-MM-DD).' };
  }
  if (diffCalendarDays(dateStr.trim(), todayStr) < 0) {
    return { valid: false, error: 'Study date cannot be in the future.' };
  }
  return { valid: true };
}

export function isValidExamDate(dateStr: string): {
  valid: boolean;
  error?: string;
} {
  if (!dateStr || !dateStr.trim()) {
    return { valid: false, error: 'Exam date is required.' };
  }
  const parsed = parseLocalDate(dateStr.trim());
  if (!parsed) {
    return { valid: false, error: 'Please enter a valid calendar date (YYYY-MM-DD).' };
  }
  return { valid: true };
}

/**
 * Returns exact calendar day difference: (toDateStr - fromDateStr) in days.
 * Positive when toDateStr is after fromDateStr.
 */
export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  if (!from || !to) {
    return NaN;
  }
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    return getTodayDateString();
  }
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays, 12, 0, 0, 0);
  const year = next.getFullYear();
  const month = String(next.getMonth() + 1).padStart(2, '0');
  const day = String(next.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Last 7 calendar days = today and the previous 6 days (diff in [0, 6]).
 */
export function isWithinLast7Days(dateStr: string, todayStr: string = getTodayDateString()): boolean {
  const diff = diffCalendarDays(dateStr, todayStr);
  return !Number.isNaN(diff) && diff >= 0 && diff <= 6;
}

export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    return dateStr;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortWeekday(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    return dateStr;
  }
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
  });
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hrs}h`;
  }
  return `${hrs}h ${mins}m`;
}

export function formatHoursDecimal(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0';
  const hours = Number((minutes / 60).toFixed(2));
  return hours === 0 ? '0' : String(hours);
}
