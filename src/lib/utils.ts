import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { Expense, Category, CATEGORY_COLORS } from './types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getTotalAmount(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getMonthlyExpenses(expenses: Expense[], date: Date = new Date()): Expense[] {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return expenses.filter((e) =>
    isWithinInterval(parseISO(e.date), { start, end })
  );
}

export function getExpensesByCategory(expenses: Expense[]): Record<Category, number> {
  const result = {} as Record<Category, number>;
  for (const expense of expenses) {
    result[expense.category] = (result[expense.category] ?? 0) + expense.amount;
  }
  return result;
}

export function getCategoryChartData(expenses: Expense[]) {
  const byCategory = getExpensesByCategory(expenses);
  return Object.entries(byCategory)
    .map(([category, amount]) => ({
      name: category as Category,
      value: amount,
      color: CATEGORY_COLORS[category as Category],
    }))
    .sort((a, b) => b.value - a.value);
}

export function getMonthlyTrendData(expenses: Expense[], months: number = 6) {
  const result: { month: string; amount: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthExpenses = getMonthlyExpenses(expenses, date);
    result.push({
      month: format(date, 'MMM yyyy'),
      amount: getTotalAmount(monthExpenses),
    });
  }
  return result;
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Amount', 'Category', 'Description'];
  const rows = expenses.map((e) => [
    e.date,
    e.amount.toString(),
    e.category,
    `"${e.description.replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `expenses_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
