'use client';

import { useEffect, useState } from 'react';
import { useParams, notFound } from 'next/navigation';
import { useExpenses } from '@/hooks/useExpenses';
import ExpenseForm from '@/components/ExpenseForm';
import { Expense, Category } from '@/lib/types';
import { getExpenseById } from '@/lib/storage';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function EditExpensePage() {
  const { id } = useParams<{ id: string }>();
  const { updateExpense, isLoaded } = useExpenses();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [notFoundFlag, setNotFoundFlag] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    const found = getExpenseById(id);
    if (!found) {
      setNotFoundFlag(true);
    } else {
      setExpense(found);
    }
  }, [id, isLoaded]);

  if (notFoundFlag) notFound();

  if (!expense) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  function handleSubmit(data: {
    date: string;
    amount: number;
    category: Category;
    description: string;
  }) {
    updateExpense(id, data);
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/expenses"
          className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Expense</h1>
          <p className="text-sm text-gray-500 mt-0.5">Update transaction details</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <ExpenseForm initialData={expense} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
