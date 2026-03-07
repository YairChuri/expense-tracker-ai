import { Expense } from './types';

const STORAGE_KEY = 'expense_tracker_data';

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    console.error('Failed to save expenses to localStorage');
  }
}

export function addExpense(expense: Expense): void {
  const expenses = getExpenses();
  saveExpenses([...expenses, expense]);
}

export function updateExpense(updated: Expense): void {
  const expenses = getExpenses();
  saveExpenses(expenses.map((e) => (e.id === updated.id ? updated : e)));
}

export function deleteExpense(id: string): void {
  const expenses = getExpenses();
  saveExpenses(expenses.filter((e) => e.id !== id));
}

export function getExpenseById(id: string): Expense | undefined {
  return getExpenses().find((e) => e.id === id);
}
