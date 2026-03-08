// Storage layer for the Export Hub (V3)

export interface ExportHistoryEntry {
  id: string;
  template: string;
  format: 'csv' | 'json' | 'pdf';
  recordCount: number;
  totalAmount: number;
  exportedAt: string; // ISO
  destination: string;
  status: 'success' | 'failed';
}

export interface ScheduledExport {
  id: string;
  name: string;
  template: string;
  format: 'csv' | 'json' | 'pdf';
  frequency: 'daily' | 'weekly' | 'monthly';
  email: string;
  active: boolean;
  nextRunAt: string; // ISO
  createdAt: string; // ISO
  runCount: number;
}

export interface Integration {
  id: string;
  name: string;
  icon: string;
  tagline: string;
  connected: boolean;
  account?: string;
  lastSyncAt?: string;
}

export interface SharedLink {
  id: string;
  url: string;
  template: string;
  expiresAt: string | null; // ISO or null = never
  createdAt: string; // ISO
  viewCount: number;
}

// ─── Default data ────────────────────────────────────────────────────────────

export const DEFAULT_INTEGRATIONS: Integration[] = [
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    icon: '📊',
    tagline: 'Sync expenses to a spreadsheet in real time',
    connected: false,
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    icon: '📦',
    tagline: 'Auto-backup CSV exports to your Dropbox',
    connected: false,
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    icon: '☁️',
    tagline: 'Save reports to Microsoft OneDrive',
    connected: false,
  },
  {
    id: 'notion',
    name: 'Notion',
    icon: '📝',
    tagline: 'Push expenses to a Notion database',
    connected: false,
  },
  {
    id: 'slack',
    name: 'Slack',
    icon: '💬',
    tagline: 'Post monthly summaries to a Slack channel',
    connected: false,
  },
  {
    id: 'airtable',
    name: 'Airtable',
    icon: '🗃️',
    tagline: 'Sync to an Airtable base for advanced views',
    connected: false,
  },
];

const MOCK_HISTORY: ExportHistoryEntry[] = [
  {
    id: 'h1',
    template: 'Monthly Summary',
    format: 'pdf',
    recordCount: 23,
    totalAmount: 1842.5,
    exportedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    destination: 'Download',
    status: 'success',
  },
  {
    id: 'h2',
    template: 'Tax Report',
    format: 'csv',
    recordCount: 87,
    totalAmount: 9243.0,
    exportedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    destination: 'Google Sheets',
    status: 'success',
  },
  {
    id: 'h3',
    template: 'Category Analysis',
    format: 'json',
    recordCount: 87,
    totalAmount: 9243.0,
    exportedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
    destination: 'Download',
    status: 'success',
  },
  {
    id: 'h4',
    template: 'Monthly Summary',
    format: 'pdf',
    recordCount: 19,
    totalAmount: 1320.75,
    exportedAt: new Date(Date.now() - 32 * 86400000).toISOString(),
    destination: 'Email',
    status: 'success',
  },
  {
    id: 'h5',
    template: 'Tax Report',
    format: 'csv',
    recordCount: 0,
    totalAmount: 0,
    exportedAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    destination: 'Dropbox',
    status: 'failed',
  },
];

// ─── Storage helpers ──────────────────────────────────────────────────────────

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// ─── History ─────────────────────────────────────────────────────────────────

const HISTORY_KEY = 'export_hub_history';

export function getHistory(): ExportHistoryEntry[] {
  const stored = read<ExportHistoryEntry[] | null>(HISTORY_KEY, null);
  if (stored === null) {
    write(HISTORY_KEY, MOCK_HISTORY);
    return MOCK_HISTORY;
  }
  return stored;
}

export function addHistoryEntry(entry: ExportHistoryEntry): void {
  write(HISTORY_KEY, [entry, ...getHistory()].slice(0, 50));
}

export function clearHistory(): void {
  write(HISTORY_KEY, []);
}

// ─── Schedules ───────────────────────────────────────────────────────────────

const SCHEDULES_KEY = 'export_hub_schedules';

export function getSchedules(): ScheduledExport[] {
  return read<ScheduledExport[]>(SCHEDULES_KEY, []);
}

export function upsertSchedule(schedule: ScheduledExport): void {
  const all = getSchedules();
  const idx = all.findIndex((s) => s.id === schedule.id);
  if (idx >= 0) all[idx] = schedule;
  else all.push(schedule);
  write(SCHEDULES_KEY, all);
}

export function deleteSchedule(id: string): void {
  write(SCHEDULES_KEY, getSchedules().filter((s) => s.id !== id));
}

// ─── Integrations ────────────────────────────────────────────────────────────

const INTEGRATIONS_KEY = 'export_hub_integrations';

export function getIntegrations(): Integration[] {
  return read<Integration[]>(INTEGRATIONS_KEY, DEFAULT_INTEGRATIONS);
}

export function saveIntegrations(integrations: Integration[]): void {
  write(INTEGRATIONS_KEY, integrations);
}

// ─── Shared links ────────────────────────────────────────────────────────────

const LINKS_KEY = 'export_hub_links';

export function getSharedLinks(): SharedLink[] {
  return read<SharedLink[]>(LINKS_KEY, []);
}

export function addSharedLink(link: SharedLink): void {
  write(LINKS_KEY, [link, ...getSharedLinks()].slice(0, 20));
}

export function deleteSharedLink(id: string): void {
  write(LINKS_KEY, getSharedLinks().filter((l) => l.id !== id));
}

// ─── Utils ───────────────────────────────────────────────────────────────────

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function nextRunDate(frequency: ScheduledExport['frequency']): string {
  const d = new Date();
  if (frequency === 'daily') d.setDate(d.getDate() + 1);
  else if (frequency === 'weekly') d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

export function fakeAccount(integrationId: string): string {
  const accounts: Record<string, string> = {
    'google-sheets': 'user@gmail.com',
    dropbox: 'user@dropbox.com',
    onedrive: 'user@outlook.com',
    notion: 'user@notion.so',
    slack: 'workspace: my-team',
    airtable: 'user@airtable.com',
  };
  return accounts[integrationId] ?? 'user@example.com';
}
