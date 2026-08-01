// Date/time helpers used across pages

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleString();
}

export function formatDate(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleDateString();
}

export function formatTime(isoString) {
  if (!isoString) return '-';
  return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Today's date as YYYY-MM-DD (local timezone)
export function todayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Current local time as HH:MM (24h), for limiting time pickers
export function nowHHMM() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Convert date picker value to ISO8601 for the API
export function toISODate(dateStr) {
  return `${dateStr}T00:00:00.000Z`;
}

// Combine date + time into ISO8601 string
export function toISO(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr}`).toISOString();
}

export const STATUS_COLORS = {
  pending: '#f59e0b',
  approved: '#22c55e',
  rejected: '#ef4444',
  cancelled: '#6b7280',
};

export const SPACE_TYPE_LABELS = {
  desk: 'Desk',
  meeting_room: 'Meeting Room',
};

// Turn API validation errors into readable text
export function formatApiError(error) {
  if (error.errors?.length) {
    return error.errors.map((e) => e.message).join(', ');
  }
  return error.message || 'Something went wrong';
}
