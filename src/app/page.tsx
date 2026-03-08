'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useExpenses } from '@/hooks/useExpenses';
import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import ExpenseItem from '@/components/ExpenseItem';
import DeleteModal from '@/components/DeleteModal';
import { PlusCircle, ArrowRight, ReceiptText, Sparkles, Share2, Zap } from 'lucide-react';

export default function DashboardPage() {
  const { expenses, deleteExpense, loadSampleData, isLoaded } = useExpenses();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const recentExpenses = [...expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link
          href="/add"
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200"
        >
          <PlusCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Add Expense</span>
        </Link>
      </div>

      {expenses.length === 0 ? (
        /* Empty state */
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 gap-4">
          <div className="bg-indigo-50 p-4 rounded-2xl">
            <ReceiptText className="w-10 h-10 text-indigo-400" />
          </div>
          <div className="text-center">
            <h2 className="text-base font-semibold text-gray-800">No expenses yet</h2>
            <p className="text-sm text-gray-500 mt-1">
              Start tracking your spending by adding your first expense.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/add"
              className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Add First Expense
            </Link>
            <button
              onClick={loadSampleData}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Load Sample Data
            </button>
          </div>
        </div>
      ) : (
        <>
          <SummaryCards expenses={expenses} />

          {/* Export Hub promo */}
          <Link
            href="/export"
            className="flex items-center gap-4 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl px-6 py-4 text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 transition-all group"
          >
            <div className="bg-white/20 p-2.5 rounded-xl">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">Export Hub</span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <Zap className="w-3 h-3" /> New
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-0.5">
                Templates, schedules, cloud integrations &amp; shareable links
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-300 group-hover:translate-x-1 transition-transform" />
          </Link>

          <SpendingChart expenses={expenses} />

          {/* Recent expenses */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between px-6 pt-5 pb-2">
              <h3 className="text-base font-semibold text-gray-800">Recent Expenses</h3>
              <Link
                href="/expenses"
                className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700 font-medium"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="px-2 pb-3">
              {recentExpenses.map((e) => (
                <ExpenseItem key={e.id} expense={e} onDelete={setDeleteId} />
              ))}
            </div>
          </div>
        </>
      )}

      {deleteId && (
        <DeleteModal
          onConfirm={() => {
            deleteExpense(deleteId);
            setDeleteId(null);
          }}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
