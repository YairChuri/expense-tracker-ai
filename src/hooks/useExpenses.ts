'use client';

import { useState, useEffect, useCallback } from 'react';
import { Expense, ExpenseFilters, Category } from '@/lib/types';
import {
  getExpenses,
  saveExpenses,
  addExpense as storageAdd,
  updateExpense as storageUpdate,
  deleteExpense as storageDelete,
} from '@/lib/storage';
import { generateId } from '@/lib/utils';
import { buildSampleExpenses } from '@/lib/sampleData';

const DEFAULT_FILTERS: ExpenseFilters = {
  search: '',
  category: 'All',
  dateFrom: '',
  dateTo: '',
};

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setExpenses(getExpenses());
    setIsLoaded(true);
  }, []);

  const addExpense = useCallback(
    (data: { date: string; amount: number; category: Category; description: string }) => {
      const now = new Date().toISOString();
      const expense: Expense = {
        id: generateId(),
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      storageAdd(expense);
      setExpenses(getExpenses());
      return expense;
    },
    []
  );

  const updateExpense = useCallback((id: string, data: Partial<Omit<Expense, 'id' | 'createdAt'>>) => {
    const all = getExpenses();
    const existing = all.find((e) => e.id === id);
    if (!existing) return;
    const updated: Expense = { ...existing, ...data, updatedAt: new Date().toISOString() };
    storageUpdate(updated);
    setExpenses(getExpenses());
    return updated;
  }, []);

  const deleteExpense = useCallback((id: string) => {
    storageDelete(id);
    setExpenses(getExpenses());
  }, []);

  const loadSampleData = useCallback(() => {
    const samples = buildSampleExpenses();
    saveExpenses(samples);
    setExpenses(getExpenses());
  }, []);

  const filteredExpenses = expenses.filter((e) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      )
        return false;
    }
    if (filters.category !== 'All' && e.category !== filters.category) return false;
    if (filters.dateFrom && e.date < filters.dateFrom) return false;
    if (filters.dateTo && e.date > filters.dateTo) return false;
    return true;
  });

  const sortedExpenses = [...filteredExpenses].sort((a, b) => b.date.localeCompare(a.date));

  return {
    expenses,
    filteredExpenses: sortedExpenses,
    filters,
    setFilters,
    addExpense,
    updateExpense,
    deleteExpense,
    loadSampleData,
    isLoaded,
    resetFilters: () => setFilters(DEFAULT_FILTERS),
  };
}
