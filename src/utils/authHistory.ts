export interface AuthHistoryEntry {
  id: string;
  action: 'Signed in' | 'Signed out';
  email: string;
  name: string;
  timestamp: string;
  sessionKey?: string;
}

const STORAGE_KEY = 'skillswap_auth_history_v1';
const MAX_ENTRIES = 12;

export function readAuthHistory(): AuthHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AuthHistoryEntry =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            (item.action === 'Signed in' || item.action === 'Signed out') &&
            typeof item.email === 'string' &&
            typeof item.timestamp === 'string'
        )
    );
  } catch {
    return [];
  }
}

export function recordAuthEvent(entry: {
  action: 'Signed in' | 'Signed out';
  email: string;
  name: string;
  sessionKey?: string;
}): AuthHistoryEntry[] {
  const existing = readAuthHistory();
  if (
    entry.sessionKey &&
    existing.some((e) => e.action === entry.action && e.sessionKey === entry.sessionKey)
  ) {
    return existing;
  }

  const next: AuthHistoryEntry[] = [
    {
      id: `auth-${Date.now()}`,
      action: entry.action,
      email: entry.email || 'Unknown email',
      name: entry.name || 'Student',
      timestamp: new Date().toISOString(),
      sessionKey: entry.sessionKey,
    },
    ...existing,
  ].slice(0, MAX_ENTRIES);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return next;
}

export function formatAuthTimestamp(isoString?: string | null): string {
  if (!isoString) return 'Not available';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
