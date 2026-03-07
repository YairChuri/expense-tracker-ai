'use client';

import { Expense } from '@/lib/types';
import { formatCurrency, getTotalAmount, getMonthlyExpenses, getExpensesByCategory } from '@/lib/utils';
import { DollarSign, Calendar, TrendingUp, Tag } from 'lucide-react';

interface Props {
  expenses: Expense[];
}

export default function SummaryCards({ expenses }: Props) {
  const total = getTotalAmount(expenses);
  const monthly = getTotalAmount(getMonthlyExpenses(expenses));
  const byCategory = getExpensesByCategory(expenses);

  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  const now = new Date();
  const daysThisMonth = now.getDate();
  const dailyAvg = daysThisMonth > 0 ? monthly / daysThisMonth : 0;

  const cards = [
    {
      label: 'Total Expenses',
      value: formatCurrency(total),
      sub: `${expenses.length} transactions`,
      icon: DollarSign,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'This Month',
      value: formatCurrency(monthly),
      sub: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
      icon: Calendar,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Daily Average',
      value: formatCurrency(dailyAvg),
      sub: 'This month so far',
      icon: TrendingUp,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
    {
      label: 'Top Category',
      value: topCategory ? topCategory[0] : '—',
      sub: topCategory ? formatCurrency(topCategory[1]) : 'No expenses yet',
      icon: Tag,
      color: 'text-pink-600',
      bg: 'bg-pink-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ label, value, sub, icon: Icon, color, bg }) => (
        <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 font-medium">{label}</p>
              <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
              <p className="text-xs text-gray-400 mt-1">{sub}</p>
            </div>
            <div className={`${bg} p-2 rounded-xl`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
