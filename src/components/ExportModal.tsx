'use client';

import { useState, useMemo } from 'react';
import { X, Download, FileText, FileJson, Printer, Calendar, Tag, Eye, EyeOff } from 'lucide-react';
import { format } from 'date-fns';
import { Expense, Category, CATEGORIES, CATEGORY_COLORS } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';

type ExportFormat = 'csv' | 'json' | 'pdf';

interface ExportModalProps {
  expenses: Expense[];
  onClose: () => void;
}

const FORMAT_OPTIONS: { id: ExportFormat; label: string; icon: React.ReactNode; desc: string }[] = [
  { id: 'csv', label: 'CSV', icon: <FileText className="w-5 h-5" />, desc: 'Spreadsheet compatible' },
  { id: 'json', label: 'JSON', icon: <FileJson className="w-5 h-5" />, desc: 'Structured data' },
  { id: 'pdf', label: 'PDF', icon: <Printer className="w-5 h-5" />, desc: 'Print-ready report' },
];

export default function ExportModal({ expenses, onClose }: ExportModalProps) {
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(new Set(CATEGORIES));
  const [filename, setFilename] = useState(`expenses_${format(new Date(), 'yyyy-MM-dd')}`);
  const [isExporting, setIsExporting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        if (!selectedCategories.has(e.category)) return false;
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, selectedCategories, dateFrom, dateTo]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const toggleCategory = (cat: Category) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleAllCategories = () => {
    if (selectedCategories.size === CATEGORIES.length) {
      setSelectedCategories(new Set());
    } else {
      setSelectedCategories(new Set(CATEGORIES));
    }
  };

  const triggerDownload = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doExportCSV = () => {
    const headers = ['Date', 'Category', 'Amount', 'Description'];
    const rows = filteredExpenses.map((e) => [
      e.date,
      e.category,
      e.amount.toFixed(2),
      `"${e.description.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
  };

  const doExportJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      filters: { dateFrom: dateFrom || null, dateTo: dateTo || null, categories: Array.from(selectedCategories) },
      summary: { count: filteredExpenses.length, total: totalAmount },
      expenses: filteredExpenses.map(({ id, date, amount, category, description }) => ({
        id,
        date,
        amount,
        category,
        description,
      })),
    };
    triggerDownload(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      `${filename}.json`
    );
  };

  const doExportPDF = () => {
    const win = window.open('', '_blank');
    if (!win) return;

    const rows = filteredExpenses
      .map(
        (e) => `
        <tr>
          <td>${formatDate(e.date)}</td>
          <td>${e.category}</td>
          <td class="desc">${e.description}</td>
          <td class="amount">${formatCurrency(e.amount)}</td>
        </tr>`
      )
      .join('');

    const filterMeta = [
      dateFrom || dateTo ? `${dateFrom || '—'} to ${dateTo || '—'}` : null,
      selectedCategories.size < CATEGORIES.length
        ? `Categories: ${Array.from(selectedCategories).join(', ')}`
        : null,
    ]
      .filter(Boolean)
      .join(' &nbsp;|&nbsp; ');

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${filename}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #111827; font-size: 13px; }
    h1 { font-size: 22px; font-weight: 700; color: #1e1b4b; margin-bottom: 6px; }
    .meta { color: #6b7280; font-size: 12px; margin-bottom: 28px; line-height: 1.6; }
    .summary { display: flex; gap: 24px; margin-bottom: 24px; }
    .summary-card { background: #f5f3ff; border-radius: 10px; padding: 12px 20px; }
    .summary-card .label { font-size: 11px; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
    .summary-card .value { font-size: 18px; font-weight: 700; color: #1e1b4b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    thead th { background: #4f46e5; color: white; text-align: left; padding: 10px 14px; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
    thead th:last-child { text-align: right; }
    tbody tr:nth-child(even) { background: #f9fafb; }
    tbody td { padding: 9px 14px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
    .desc { color: #6b7280; max-width: 260px; }
    .amount { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
    tfoot td { padding: 10px 14px; border-top: 2px solid #e5e7eb; font-weight: 700; background: #f5f3ff; }
    tfoot td.amount { text-align: right; color: #4f46e5; font-size: 15px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <h1>Expense Report</h1>
  <div class="meta">
    Exported ${format(new Date(), 'MMMM d, yyyy')}
    ${filterMeta ? `&nbsp;&nbsp;|&nbsp;&nbsp; ${filterMeta}` : ''}
  </div>
  <div class="summary">
    <div class="summary-card">
      <div class="label">Records</div>
      <div class="value">${filteredExpenses.length}</div>
    </div>
    <div class="summary-card">
      <div class="label">Total Amount</div>
      <div class="value">${formatCurrency(totalAmount)}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th><th>Category</th><th>Description</th><th>Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="3">Total</td>
        <td class="amount">${formatCurrency(totalAmount)}</td>
      </tr>
    </tfoot>
  </table>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
    win.document.close();
  };

  const handleExport = async () => {
    if (filteredExpenses.length === 0 || isExporting) return;
    setIsExporting(true);
    // Brief pause so spinner renders, giving visual feedback
    await new Promise((r) => setTimeout(r, 500));
    try {
      if (exportFormat === 'csv') doExportCSV();
      else if (exportFormat === 'json') doExportJSON();
      else doExportPDF();
    } finally {
      setIsExporting(false);
    }
  };

  const previewRows = filteredExpenses.slice(0, 8);
  const extraRows = filteredExpenses.length - previewRows.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-50 p-2 rounded-xl">
              <Download className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">Export Expenses</h2>
              <p className="text-xs text-gray-400">Configure options, preview, then download</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Format selection */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2.5 block">Export Format</label>
            <div className="grid grid-cols-3 gap-3">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setExportFormat(opt.id)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-sm font-medium ${
                    exportFormat === opt.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                  <span
                    className={`text-xs font-normal ${
                      exportFormat === opt.id ? 'text-indigo-400' : 'text-gray-400'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Date range */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2.5 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-gray-400" />
              Date Range
              <span className="text-xs font-normal text-gray-400 ml-1">(optional)</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Category filter */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-gray-400" />
                Categories
              </label>
              <button
                onClick={toggleAllCategories}
                className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
              >
                {selectedCategories.size === CATEGORIES.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const selected = selectedCategories.has(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border-2 transition-all ${
                      selected
                        ? 'border-transparent text-white'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                    }`}
                    style={selected ? { backgroundColor: CATEGORY_COLORS[cat] } : {}}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filename */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2.5 block">Filename</label>
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="flex-1 px-3 py-2 text-sm text-gray-700 focus:outline-none"
                placeholder="filename"
              />
              <span className="px-3 py-2 text-sm text-gray-400 bg-gray-50 border-l border-gray-200 shrink-0">
                .{exportFormat}
              </span>
            </div>
          </div>

          {/* Preview toggle */}
          <div>
            <button
              onClick={() => setShowPreview((v) => !v)}
              className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors"
            >
              {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showPreview ? 'Hide preview' : 'Preview data'}
            </button>

            {showPreview && (
              <div className="mt-3 rounded-xl border border-gray-200 overflow-hidden">
                {filteredExpenses.length === 0 ? (
                  <div className="py-10 text-center text-sm text-gray-400">
                    No records match your filters
                  </div>
                ) : (
                  <>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                          <th className="text-left px-4 py-2.5 font-semibold">Date</th>
                          <th className="text-left px-4 py-2.5 font-semibold">Category</th>
                          <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                          <th className="text-right px-4 py-2.5 font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {previewRows.map((e) => (
                          <tr key={e.id} className="hover:bg-gray-50/50">
                            <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">
                              {formatDate(e.date)}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className="inline-block px-2 py-0.5 rounded-full text-xs font-medium text-white"
                                style={{ backgroundColor: CATEGORY_COLORS[e.category] }}
                              >
                                {e.category}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-gray-700 max-w-[180px] truncate">
                              {e.description}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900 whitespace-nowrap">
                              {formatCurrency(e.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {extraRows > 0 && (
                      <div className="px-4 py-2.5 text-xs text-gray-400 bg-gray-50 border-t border-gray-100 text-center">
                        + {extraRows} more record{extraRows !== 1 ? 's' : ''} not shown in preview
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/60 shrink-0">
          {/* Summary */}
          <div className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">{filteredExpenses.length}</span>{' '}
            record{filteredExpenses.length !== 1 ? 's' : ''}
            <span className="text-gray-300 mx-2">|</span>
            <span className="font-semibold text-gray-900">{formatCurrency(totalAmount)}</span> total
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={filteredExpenses.length === 0 || isExporting}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-indigo-200"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Export {exportFormat.toUpperCase()}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
