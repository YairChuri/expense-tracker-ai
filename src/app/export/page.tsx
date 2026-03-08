'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import {
  ArrowLeft, Download, Mail, Clock, History, Plug, Share2,
  FileText, FileJson, Printer, CheckCircle2, XCircle, AlertCircle,
  RefreshCw, Copy, Check, Zap, Trash2, Plus, ExternalLink,
  ToggleLeft, ToggleRight, Send, Calendar,
} from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import { Expense, CATEGORY_COLORS } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ExportHistoryEntry, ScheduledExport, Integration, SharedLink,
  getHistory, addHistoryEntry, clearHistory,
  getSchedules, upsertSchedule, deleteSchedule,
  getIntegrations, saveIntegrations,
  getSharedLinks, addSharedLink, deleteSharedLink,
  generateId, nextRunDate, fakeAccount,
} from '@/lib/exportHub';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'templates' | 'schedule' | 'history' | 'integrations' | 'share';
type ExportFormat = 'csv' | 'json' | 'pdf';

interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  format: ExportFormat;
  accent: string;
  filterFn: (expenses: Expense[]) => Expense[];
}

// ─── Templates config ─────────────────────────────────────────────────────────

const now = new Date();
const currentYear = now.getFullYear();
const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  .toISOString()
  .slice(0, 10);
const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  .toISOString()
  .slice(0, 10);
const yearStart = `${currentYear}-01-01`;
const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1)
  .toISOString()
  .slice(0, 10);

const TEMPLATES: Template[] = [
  {
    id: 'tax-report',
    name: 'Tax Report',
    description: `All expenses for ${currentYear}, sorted by date. Ready for your accountant.`,
    icon: '🧾',
    format: 'csv',
    accent: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    filterFn: (e) => e.filter((x) => x.date >= yearStart).sort((a, b) => a.date.localeCompare(b.date)),
  },
  {
    id: 'monthly-summary',
    name: 'Monthly Summary',
    description: `This month's expenses in a print-ready PDF report.`,
    icon: '📅',
    format: 'pdf',
    accent: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    filterFn: (e) =>
      e
        .filter((x) => x.date >= currentMonthStart && x.date <= currentMonthEnd)
        .sort((a, b) => b.date.localeCompare(a.date)),
  },
  {
    id: 'category-analysis',
    name: 'Category Analysis',
    description: 'All expenses structured as JSON with per-category breakdowns.',
    icon: '📊',
    format: 'json',
    accent: 'bg-violet-50 border-violet-200 text-violet-700',
    filterFn: (e) => [...e].sort((a, b) => a.category.localeCompare(b.category)),
  },
  {
    id: 'top-spenders',
    name: 'Top Expenses',
    description: 'Your 50 highest individual expenses, sorted by amount.',
    icon: '💸',
    format: 'csv',
    accent: 'bg-rose-50 border-rose-200 text-rose-700',
    filterFn: (e) => [...e].sort((a, b) => b.amount - a.amount).slice(0, 50),
  },
  {
    id: 'food-transport',
    name: 'Food & Transport',
    description: 'Food and Transportation expenses from the last 3 months.',
    icon: '🚗',
    format: 'csv',
    accent: 'bg-orange-50 border-orange-200 text-orange-700',
    filterFn: (e) =>
      e
        .filter((x) => ['Food', 'Transportation'].includes(x.category) && x.date >= threeMonthsAgo)
        .sort((a, b) => b.date.localeCompare(a.date)),
  },
  {
    id: 'year-review',
    name: 'Year in Review',
    description: `A full PDF report of all ${currentYear} spending, month by month.`,
    icon: '🎯',
    format: 'pdf',
    accent: 'bg-sky-50 border-sky-200 text-sky-700',
    filterFn: (e) => e.filter((x) => x.date >= yearStart).sort((a, b) => b.date.localeCompare(a.date)),
  },
];

// ─── Mock QR code ─────────────────────────────────────────────────────────────

function MockQRCode({ value }: { value: string }) {
  const SIZE = 21;
  const seed = value.split('').reduce((n, c) => ((n * 31) ^ c.charCodeAt(0)) >>> 0, 7);

  const grid = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => {
      // Top-left finder
      if (r < 7 && c < 7) {
        if (r === 0 || r === 6 || c === 0 || c === 6) return true;
        if (r >= 2 && r <= 4 && c >= 2 && c <= 4) return true;
        return false;
      }
      // Top-right finder
      if (r < 7 && c >= 14) {
        const lc = c - 14;
        if (r === 0 || r === 6 || lc === 0 || lc === 6) return true;
        if (r >= 2 && r <= 4 && lc >= 2 && lc <= 4) return true;
        return false;
      }
      // Bottom-left finder
      if (r >= 14 && c < 7) {
        const lr = r - 14;
        if (lr === 0 || lr === 6 || c === 0 || c === 6) return true;
        if (lr >= 2 && lr <= 4 && c >= 2 && c <= 4) return true;
        return false;
      }
      // Timing strips
      if (r === 6 || c === 6) return (r + c) % 2 === 0;
      // Data modules
      const n = (((seed ^ (r * 127 + c * 31)) * 1664525 + 1013904223) >>> 0);
      return n % 5 !== 0;
    })
  );

  return (
    <div className="inline-block bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
      <div
        className="grid gap-px"
        style={{ gridTemplateColumns: `repeat(${SIZE}, 8px)` }}
      >
        {grid.flat().map((cell, i) => (
          <div key={i} className={`w-2 h-2 ${cell ? 'bg-gray-900' : 'bg-white'}`} />
        ))}
      </div>
    </div>
  );
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildCSV(expenses: Expense[]): string {
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    `"${e.description.replace(/"/g, '""')}"`,
  ]);
  return ['Date,Category,Amount,Description', ...rows.map((r) => r.join(','))].join('\n');
}

function buildJSON(expenses: Expense[], template: Template): object {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory: Record<string, number> = {};
  expenses.forEach((e) => {
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
  });
  return {
    report: template.name,
    exportedAt: new Date().toISOString(),
    summary: { count: expenses.length, total, byCategory },
    expenses: expenses.map(({ id, date, amount, category, description }) => ({
      id, date, amount, category, description,
    })),
  };
}

function buildPDFWindow(expenses: Expense[], template: Template): Window | null {
  const win = window.open('', '_blank');
  if (!win) return null;
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses
    .map(
      (e) => `<tr>
        <td>${formatDate(e.date)}</td>
        <td><span style="background:${CATEGORY_COLORS[e.category]};color:#fff;padding:2px 8px;border-radius:999px;font-size:11px">${e.category}</span></td>
        <td class="desc">${e.description}</td>
        <td class="amt">${formatCurrency(e.amount)}</td>
      </tr>`
    )
    .join('');

  win.document.write(`<!DOCTYPE html><html><head><title>${template.name}</title><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,sans-serif;padding:40px;color:#111827;font-size:13px}
    .header{border-bottom:3px solid #4f46e5;padding-bottom:16px;margin-bottom:24px}
    h1{font-size:24px;font-weight:800;color:#1e1b4b}
    .sub{color:#6b7280;margin-top:4px;font-size:13px}
    .stats{display:flex;gap:16px;margin-bottom:24px}
    .stat{background:#f5f3ff;border-radius:10px;padding:12px 20px;flex:1}
    .stat-label{font-size:11px;color:#7c3aed;text-transform:uppercase;letter-spacing:.05em;font-weight:600}
    .stat-value{font-size:20px;font-weight:700;color:#1e1b4b;margin-top:2px}
    table{width:100%;border-collapse:collapse}
    th{background:#4f46e5;color:#fff;text-align:left;padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
    th:last-child{text-align:right}
    td{padding:9px 12px;border-bottom:1px solid #f3f4f6;vertical-align:middle}
    tr:nth-child(even) td{background:#fafafa}
    .desc{color:#6b7280;max-width:240px}
    .amt{text-align:right;font-weight:600}
    tfoot td{padding:10px 12px;border-top:2px solid #4f46e5;font-weight:700;background:#ede9fe}
    tfoot .amt{color:#4f46e5;font-size:15px}
    @media print{body{padding:20px}}
  </style></head><body>
    <div class="header">
      <h1>${template.icon} ${template.name}</h1>
      <div class="sub">Exported ${format(new Date(), 'MMMM d, yyyy')} &nbsp;•&nbsp; ExpenseAI</div>
    </div>
    <div class="stats">
      <div class="stat"><div class="stat-label">Records</div><div class="stat-value">${expenses.length}</div></div>
      <div class="stat"><div class="stat-label">Total Amount</div><div class="stat-value">${formatCurrency(total)}</div></div>
    </div>
    <table>
      <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td colspan="3">Total</td><td class="amt">${formatCurrency(total)}</td></tr></tfoot>
    </table>
    <script>window.onload=()=>window.print()</script>
  </body></html>`);
  win.document.close();
  return win;
}

function formatBadge(fmt: ExportFormat) {
  const map: Record<ExportFormat, string> = {
    csv: 'bg-emerald-100 text-emerald-700',
    json: 'bg-violet-100 text-violet-700',
    pdf: 'bg-rose-100 text-rose-700',
  };
  return map[fmt];
}

function FormatIcon({ fmt }: { fmt: ExportFormat }) {
  if (fmt === 'csv') return <FileText className="w-3.5 h-3.5" />;
  if (fmt === 'json') return <FileJson className="w-3.5 h-3.5" />;
  return <Printer className="w-3.5 h-3.5" />;
}

// ─── Tab: Templates ───────────────────────────────────────────────────────────

function TemplatesTab({
  expenses,
  onExported,
}: {
  expenses: Expense[];
  onExported: (entry: ExportHistoryEntry) => void;
}) {
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = async (template: Template) => {
    setExporting(template.id);
    await new Promise((r) => setTimeout(r, 700));

    const filtered = template.filterFn(expenses);
    const total = filtered.reduce((s, e) => s + e.amount, 0);
    const filename = `${template.id}_${format(new Date(), 'yyyy-MM-dd')}`;

    if (template.format === 'csv') {
      triggerDownload(new Blob([buildCSV(filtered)], { type: 'text/csv' }), `${filename}.csv`);
    } else if (template.format === 'json') {
      triggerDownload(
        new Blob([JSON.stringify(buildJSON(filtered, template), null, 2)], { type: 'application/json' }),
        `${filename}.json`
      );
    } else {
      buildPDFWindow(filtered, template);
    }

    onExported({
      id: generateId(),
      template: template.name,
      format: template.format,
      recordCount: filtered.length,
      totalAmount: total,
      exportedAt: new Date().toISOString(),
      destination: 'Download',
      status: 'success',
    });

    setExporting(null);
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Export Templates</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Pre-configured exports for common use cases. Click to download instantly.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TEMPLATES.map((t) => {
          const filtered = t.filterFn(expenses);
          const isExporting = exporting === t.id;
          return (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="text-3xl">{t.icon}</div>
                <span
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${formatBadge(t.format)}`}
                >
                  <FormatIcon fmt={t.format} />
                  {t.format}
                </span>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">{t.name}</h3>
                <p className="text-sm text-gray-500 mt-1 leading-relaxed">{t.description}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {filtered.length} record{filtered.length !== 1 ? 's' : ''}
                  {filtered.length > 0 && (
                    <> &nbsp;•&nbsp; {formatCurrency(filtered.reduce((s, e) => s + e.amount, 0))}</>
                  )}
                </span>
                <button
                  onClick={() => handleExport(t)}
                  disabled={filtered.length === 0 || !!exporting}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {isExporting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Exporting…
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Export
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tab: Schedule ────────────────────────────────────────────────────────────

function ScheduleTab() {
  const [schedules, setSchedules] = useState<ScheduledExport[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    template: TEMPLATES[0].id,
    format: 'csv' as ExportFormat,
    frequency: 'monthly' as ScheduledExport['frequency'],
    email: '',
  });

  useEffect(() => {
    setSchedules(getSchedules());
  }, []);

  const handleSave = () => {
    if (!form.email || !form.name) return;
    const schedule: ScheduledExport = {
      id: generateId(),
      name: form.name,
      template: TEMPLATES.find((t) => t.id === form.template)?.name ?? form.template,
      format: form.format,
      frequency: form.frequency,
      email: form.email,
      active: true,
      nextRunAt: nextRunDate(form.frequency),
      createdAt: new Date().toISOString(),
      runCount: 0,
    };
    upsertSchedule(schedule);
    setSchedules(getSchedules());
    setShowForm(false);
    setForm({ name: '', template: TEMPLATES[0].id, format: 'csv', frequency: 'monthly', email: '' });
  };

  const handleToggle = (id: string) => {
    const all = getSchedules().map((s) => (s.id === id ? { ...s, active: !s.active } : s));
    all.forEach(upsertSchedule);
    setSchedules(all);
  };

  const handleDelete = (id: string) => {
    deleteSchedule(id);
    setSchedules(getSchedules());
  };

  const freqLabels: Record<ScheduledExport['frequency'], string> = {
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Scheduled Exports</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Automatically export and email your data on a recurring schedule.
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Schedule
        </button>
      </div>

      {/* Add schedule form */}
      {showForm && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 mb-6">
          <h3 className="text-sm font-semibold text-indigo-900 mb-4">New Scheduled Export</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-indigo-700 font-medium mb-1 block">Schedule Name</label>
              <input
                type="text"
                placeholder="e.g. Monthly Finance Report"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-indigo-700 font-medium mb-1 block">Email address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-indigo-700 font-medium mb-1 block">Template</label>
              <select
                value={form.template}
                onChange={(e) => setForm((f) => ({ ...f, template: e.target.value }))}
                className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-indigo-700 font-medium mb-1 block">Format</label>
                <select
                  value={form.format}
                  onChange={(e) => setForm((f) => ({ ...f, format: e.target.value as ExportFormat }))}
                  className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="csv">CSV</option>
                  <option value="json">JSON</option>
                  <option value="pdf">PDF</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-indigo-700 font-medium mb-1 block">Frequency</label>
                <select
                  value={form.frequency}
                  onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value as ScheduledExport['frequency'] }))}
                  className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSave}
              disabled={!form.email || !form.name}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" />
              Create Schedule
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {schedules.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 flex flex-col items-center gap-3 text-center">
          <div className="bg-gray-50 p-4 rounded-2xl">
            <Clock className="w-8 h-8 text-gray-300" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">No schedules yet</p>
            <p className="text-xs text-gray-400 mt-1">Create one to start automating your exports.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((s) => (
            <div
              key={s.id}
              className={`bg-white rounded-2xl border p-5 flex items-center gap-4 ${
                s.active ? 'border-gray-100 shadow-sm' : 'border-gray-100 opacity-60'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900 text-sm">{s.name}</span>
                  <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${formatBadge(s.format)}`}>
                    <FormatIcon fmt={s.format} />
                    {s.format.toUpperCase()}
                  </span>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    {freqLabels[s.frequency]}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                  <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{s.email}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />
                    Next: {format(parseISO(s.nextRunAt), 'MMM d, yyyy')}
                  </span>
                  {s.runCount > 0 && <span>{s.runCount} run{s.runCount !== 1 ? 's' : ''}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => handleToggle(s.id)} className="text-gray-400 hover:text-indigo-600 transition-colors">
                  {s.active
                    ? <ToggleRight className="w-6 h-6 text-indigo-500" />
                    : <ToggleLeft className="w-6 h-6" />}
                </button>
                <button onClick={() => handleDelete(s.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab: History ─────────────────────────────────────────────────────────────

function HistoryTab({ history, onClear }: { history: ExportHistoryEntry[]; onClear: () => void }) {
  const destIcon: Record<string, string> = {
    Download: '⬇️',
    Email: '📧',
    'Google Sheets': '📊',
    Dropbox: '📦',
    OneDrive: '☁️',
    Notion: '📝',
    Slack: '💬',
    Airtable: '🗃️',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Export History</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            A log of all exports from this device.
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClear}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-16 flex flex-col items-center gap-3 text-center">
          <div className="bg-gray-50 p-4 rounded-2xl">
            <History className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-600">No export history</p>
        </div>
      ) : (
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-5 top-6 bottom-6 w-px bg-gray-100" />
          <div className="space-y-3">
            {history.map((entry) => (
              <div key={entry.id} className="flex gap-4 items-start">
                <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center z-10 text-sm border-2 border-white shadow-sm ${
                  entry.status === 'success' ? 'bg-emerald-50' : 'bg-red-50'
                }`}>
                  {entry.status === 'success'
                    ? <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    : <XCircle className="w-5 h-5 text-red-400" />}
                </div>
                <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 text-sm">{entry.template}</span>
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${formatBadge(entry.format)}`}>
                          <FormatIcon fmt={entry.format} />
                          {entry.format.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1 flex items-center gap-2 flex-wrap">
                        <span>{formatDistanceToNow(parseISO(entry.exportedAt), { addSuffix: true })}</span>
                        <span>•</span>
                        <span>{destIcon[entry.destination] ?? '📤'} {entry.destination}</span>
                        {entry.status === 'success' && (
                          <>
                            <span>•</span>
                            <span>{entry.recordCount} records</span>
                            <span>•</span>
                            <span>{formatCurrency(entry.totalAmount)}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {entry.status === 'failed' && (
                      <span className="text-xs font-medium text-red-500 bg-red-50 px-2 py-0.5 rounded-full">Failed</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Integrations ────────────────────────────────────────────────────────

function IntegrationsTab() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    setIntegrations(getIntegrations());
  }, []);

  const handleToggle = async (id: string) => {
    const integration = integrations.find((i) => i.id === id);
    if (!integration) return;

    if (integration.connected) {
      // Disconnect instantly
      const updated = integrations.map((i) =>
        i.id === id ? { ...i, connected: false, account: undefined, lastSyncAt: undefined } : i
      );
      setIntegrations(updated);
      saveIntegrations(updated);
    } else {
      // Simulate OAuth flow
      setConnecting(id);
      await new Promise((r) => setTimeout(r, 1800));
      const updated = integrations.map((i) =>
        i.id === id
          ? { ...i, connected: true, account: fakeAccount(id), lastSyncAt: new Date().toISOString() }
          : i
      );
      setIntegrations(updated);
      saveIntegrations(updated);
      setConnecting(null);
    }
  };

  const connected = integrations.filter((i) => i.connected);
  const available = integrations.filter((i) => !i.connected);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Integrations</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Connect your accounts to sync exports automatically.
        </p>
      </div>

      {connected.length > 0 && (
        <div className="mb-6">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Connected</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {connected.map((i) => (
              <div key={i.id} className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-4 flex items-center gap-4">
                <div className="text-3xl">{i.icon}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900 text-sm">{i.name}</span>
                    <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{i.account}</p>
                  {i.lastSyncAt && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Synced {formatDistanceToNow(parseISO(i.lastSyncAt), { addSuffix: true })}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleToggle(i.id)}
                  className="text-xs text-gray-400 hover:text-red-500 font-medium px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        {connected.length > 0 && (
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Available</h3>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {available.map((i) => {
            const isConnecting = connecting === i.id;
            return (
              <div key={i.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4">
                <div className="text-3xl">{i.icon}</div>
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-gray-900 text-sm">{i.name}</span>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{i.tagline}</p>
                </div>
                <button
                  onClick={() => handleToggle(i.id)}
                  disabled={!!connecting}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 text-xs font-semibold text-gray-600 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  {isConnecting ? (
                    <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Connecting…</>
                  ) : (
                    <><Plug className="w-3.5 h-3.5" /> Connect</>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Share ───────────────────────────────────────────────────────────────

function ShareTab({ expenses }: { expenses: Expense[] }) {
  const [links, setLinks] = useState<SharedLink[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0].id);
  const [expiry, setExpiry] = useState<'1d' | '7d' | '30d' | 'never'>('7d');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [activeLink, setActiveLink] = useState<SharedLink | null>(null);

  useEffect(() => {
    setLinks(getSharedLinks());
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    await new Promise((r) => setTimeout(r, 1000));

    const id = generateId();
    const url = `https://expenseai.app/share/${id}`;
    const expiryDays: Record<string, number | null> = {
      '1d': 1, '7d': 7, '30d': 30, never: null,
    };
    const days = expiryDays[expiry];
    const expiresAt = days
      ? new Date(Date.now() + days * 86400000).toISOString()
      : null;

    const link: SharedLink = {
      id,
      url,
      template: TEMPLATES.find((t) => t.id === selectedTemplate)?.name ?? selectedTemplate,
      expiresAt,
      createdAt: new Date().toISOString(),
      viewCount: 0,
    };

    addSharedLink(link);
    const updated = getSharedLinks();
    setLinks(updated);
    setActiveLink(link);
    setGenerating(false);
  };

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(url);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDelete = (id: string) => {
    deleteSharedLink(id);
    setLinks(getSharedLinks());
    if (activeLink?.id === id) setActiveLink(null);
  };

  const expiryLabels: Record<string, string> = {
    '1d': '1 day', '7d': '7 days', '30d': '30 days', never: 'Never',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Share & Collaborate</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Generate shareable links and QR codes for your reports.
        </p>
      </div>

      {/* Generator */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-indigo-500" />
          <h3 className="font-semibold text-indigo-900">Generate Report Link</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs font-medium text-indigo-700 mb-1 block">Report Template</label>
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-indigo-700 mb-1 block">Link Expiry</label>
            <div className="flex gap-2">
              {(['1d', '7d', '30d', 'never'] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setExpiry(opt)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition-all ${
                    expiry === opt
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300'
                  }`}
                >
                  {expiryLabels[opt]}
                </button>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm shadow-indigo-200"
        >
          {generating ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Generating…</>
          ) : (
            <><Share2 className="w-4 h-4" /> Generate Link</>
          )}
        </button>
      </div>

      {/* Active link result */}
      {activeLink && (
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-semibold text-gray-900">Link ready — {activeLink.template}</span>
              </div>
              {activeLink.expiresAt && (
                <p className="text-xs text-gray-400 mb-3">
                  Expires {format(parseISO(activeLink.expiresAt), 'MMM d, yyyy')}
                </p>
              )}
              <div className="flex items-center gap-2 bg-gray-50 rounded-xl border border-gray-200 px-3 py-2">
                <span className="flex-1 text-xs font-mono text-gray-600 truncate">{activeLink.url}</span>
                <button
                  onClick={() => handleCopy(activeLink.url)}
                  className="shrink-0 flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {copied === activeLink.url ? <><Check className="w-3.5 h-3.5" /> Copied!</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                This is a demo link. In production, recipients could view a live report.
              </p>
            </div>
            <div className="shrink-0">
              <p className="text-xs text-gray-400 text-center mb-2">Scan to open</p>
              <MockQRCode value={activeLink.url} />
            </div>
          </div>
        </div>
      )}

      {/* Previous links */}
      {links.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Previous Links</h3>
          <div className="space-y-2">
            {links.map((link) => (
              <div key={link.id} className="bg-white border border-gray-100 rounded-xl shadow-sm px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">{link.template}</span>
                    {link.expiresAt && new Date(link.expiresAt) < new Date() && (
                      <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full font-medium">Expired</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 font-mono truncate mt-0.5">{link.url}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Created {formatDistanceToNow(parseISO(link.createdAt), { addSuffix: true })}
                    {link.expiresAt && ` · Expires ${format(parseISO(link.expiresAt), 'MMM d')}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => handleCopy(link.url)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                    {copied === link.url ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button onClick={() => handleDelete(link.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'templates', label: 'Templates', icon: <Zap className="w-4 h-4" /> },
  { id: 'schedule', label: 'Schedule', icon: <Clock className="w-4 h-4" /> },
  { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
  { id: 'integrations', label: 'Integrations', icon: <Plug className="w-4 h-4" /> },
  { id: 'share', label: 'Share', icon: <Share2 className="w-4 h-4" /> },
];

export default function ExportHubPage() {
  const { expenses, isLoaded } = useExpenses();
  const [activeTab, setActiveTab] = useState<Tab>('templates');
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleExported = (entry: ExportHistoryEntry) => {
    addHistoryEntry(entry);
    setHistory(getHistory());
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  const connectedCount = useMemo(() => {
    try {
      return getIntegrations().filter((i) => i.connected).length;
    } catch {
      return 0;
    }
  }, []);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start gap-4">
        <Link
          href="/"
          className="mt-1 p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">Export Hub</h1>
            <span className="text-xs font-semibold bg-indigo-100 text-indigo-600 px-2.5 py-1 rounded-full">
              {expenses.length} records
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            Templates, schedules, integrations, and sharing — all in one place.
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
            {tab.id === 'history' && history.length > 0 && (
              <span className={`text-xs rounded-full px-1.5 py-0.5 font-semibold ${
                activeTab === 'history' ? 'bg-indigo-500 text-indigo-100' : 'bg-gray-100 text-gray-500'
              }`}>
                {history.length}
              </span>
            )}
            {tab.id === 'integrations' && connectedCount > 0 && (
              <span className={`text-xs rounded-full px-1.5 py-0.5 font-semibold ${
                activeTab === 'integrations' ? 'bg-indigo-500 text-indigo-100' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {connectedCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="min-h-[400px]">
        {activeTab === 'templates' && (
          <TemplatesTab expenses={expenses} onExported={handleExported} />
        )}
        {activeTab === 'schedule' && <ScheduleTab />}
        {activeTab === 'history' && (
          <HistoryTab history={history} onClear={handleClearHistory} />
        )}
        {activeTab === 'integrations' && <IntegrationsTab />}
        {activeTab === 'share' && <ShareTab expenses={expenses} />}
      </div>
    </div>
  );
}
