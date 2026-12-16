export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export async function fetchPublicContent(signal) {
  let response;
  try {
    response = await fetch(`${API_URL}/public/content`, {
      signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('We could not reach the clinic server. Please check your internet connection and try again.');
  }

  if (!response.ok) {
    let message = 'The website content could not be loaded right now.';
    try {
      const data = await response.json();
      if (data?.error?.message) message = data.error.message;
    } catch {
      // Keep the friendly fallback message.
    }
    throw new Error(message);
  }

  return response.json();
}

export function telHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function isExternalHref(href) {
  return /^https?:\/\//i.test(href || '');
}

export function isSafeHref(href) {
  return (
    typeof href === 'string' &&
    href.length > 0 &&
    (href.startsWith('/') ||
      href.startsWith('#') ||
      /^https?:\/\//i.test(href) ||
      /^mailto:/i.test(href) ||
      /^tel:/i.test(href))
  );
}

export function formatTime(value) {
  if (!value) return '';
  const [hourText, minuteText = '00'] = String(value).slice(0, 5).split(':');
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return String(value);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minuteText} ${suffix}`;
}

export function toMinutes(value) {
  if (!value) return null;
  const [hour, minute = '0'] = String(value).slice(0, 5).split(':').map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}

export function formatDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!value) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', options);
}

export function formatDateRange(start, end) {
  const startText = formatDate(start);
  const endText = formatDate(end);
  if (startText && endText && startText !== endText) return `${startText} – ${endText}`;
  return startText || endText;
}

export function datesOverlap(startA, endA, startB, endB) {
  // Compare dates as local calendar days when both are date-only strings.
  const aStart = String(startA || '').slice(0, 10);
  const aEnd = String(endA || '9999-12-31').slice(0, 10);
  const bStart = String(startB || '').slice(0, 10);
  const bEnd = String(endB || '9999-12-31').slice(0, 10);
  return aStart <= bEnd && bStart <= aEnd;
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDayHours(timing) {
  if (!timing) return 'Call to confirm timing';
  if (timing.is_closed) return 'Closed';
  if (timing.opens_at && timing.closes_at) {
    return `${formatTime(timing.opens_at)} – ${formatTime(timing.closes_at)}`;
  }
  return timing.notes || 'Call to confirm timing';
}

/**
 * Returns the current open/closed state for a branch using its weekly timings,
 * temporary closure notice and the visitor's local time.
 */
export function getBranchStatus(branch, now = new Date()) {
  if (branch.temporarily_closed) {
    return {
      state: 'closed',
      label: 'Temporarily closed',
      detail: branch.temporary_closure_note || '',
    };
  }

  const today = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const timings = branch.timings || [];
  const current = timings.find((item) => Number(item.day_of_week) === today);

  if (!current) {
    return { state: 'confirm', label: 'Call to confirm timing', detail: branch.hours_note || '' };
  }

  if (!current.is_closed && !current.opens_at && !current.closes_at) {
    return { state: 'confirm', label: current.notes || 'Call to confirm timing', detail: branch.hours_note || '' };
  }

  if (current.is_closed) {
    return { state: 'closed', label: 'Closed today', detail: current.notes || branch.hours_note || '' };
  }

  const openMinutes = toMinutes(current.opens_at);
  const closeMinutes = toMinutes(current.closes_at);
  if (openMinutes === null || closeMinutes === null) {
    return { state: 'confirm', label: current.notes || 'Call to confirm timing', detail: branch.hours_note || '' };
  }

  if (minutes >= openMinutes && minutes < closeMinutes) {
    return {
      state: 'open',
      label: `Open now · until ${formatTime(current.closes_at)}`,
      detail: current.notes || '',
    };
  }

  if (minutes < openMinutes) {
    return {
      state: 'closed',
      label: `Closed now · opens today at ${formatTime(current.opens_at)}`,
      detail: current.notes || '',
    };
  }

  const next = timings.find((item) => Number(item.day_of_week) === (today + 1) % 7);
  let nextLabel = 'Closed now';
  if (next && !next.is_closed && next.opens_at) {
    nextLabel = `Closed now · opens tomorrow at ${formatTime(next.opens_at)}`;
  } else if (next && next.is_closed) {
    nextLabel = 'Closed now · closed tomorrow';
  }
  return { state: 'closed', label: nextLabel, detail: current.notes || '' };
}
