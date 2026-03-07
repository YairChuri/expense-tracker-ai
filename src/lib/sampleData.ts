import { Expense } from './types';

export const SAMPLE_EXPENSES: Omit<Expense, 'createdAt' | 'updatedAt'>[] = [
  { id: 's1',  date: '2026-03-06', amount: 42.50,  category: 'Food',           description: 'Dinner at Nobu' },
  { id: 's2',  date: '2026-03-05', amount: 120.00, category: 'Shopping',       description: 'New running shoes' },
  { id: 's3',  date: '2026-03-04', amount: 9.99,   category: 'Entertainment',  description: 'Netflix subscription' },
  { id: 's4',  date: '2026-03-03', amount: 65.00,  category: 'Bills',          description: 'Internet bill' },
  { id: 's5',  date: '2026-03-02', amount: 18.75,  category: 'Transportation', description: 'Uber to airport' },
  { id: 's6',  date: '2026-03-01', amount: 55.20,  category: 'Food',           description: 'Grocery run' },
  { id: 's7',  date: '2026-02-28', amount: 200.00, category: 'Bills',          description: 'Electricity bill' },
  { id: 's8',  date: '2026-02-25', amount: 34.99,  category: 'Entertainment',  description: 'Concert tickets' },
  { id: 's9',  date: '2026-02-22', amount: 14.50,  category: 'Food',           description: 'Coffee & pastries' },
  { id: 's10', date: '2026-02-20', amount: 89.00,  category: 'Shopping',       description: 'Amazon order' },
  { id: 's11', date: '2026-02-18', amount: 12.00,  category: 'Transportation', description: 'Parking fee' },
  { id: 's12', date: '2026-02-15', amount: 22.50,  category: 'Food',           description: 'Lunch with team' },
  { id: 's13', date: '2026-02-10', amount: 45.00,  category: 'Transportation', description: 'Monthly bus pass' },
  { id: 's14', date: '2026-02-05', amount: 79.99,  category: 'Shopping',       description: 'Wireless headphones' },
  { id: 's15', date: '2026-01-31', amount: 150.00, category: 'Bills',          description: 'Phone bill' },
  { id: 's16', date: '2026-01-28', amount: 36.80,  category: 'Food',           description: 'Thai takeout' },
  { id: 's17', date: '2026-01-20', amount: 78.40,  category: 'Food',           description: 'Birthday dinner' },
  { id: 's18', date: '2026-01-15', amount: 299.00, category: 'Shopping',       description: 'Winter jacket' },
  { id: 's19', date: '2026-01-10', amount: 15.99,  category: 'Entertainment',  description: 'Spotify subscription' },
  { id: 's20', date: '2026-01-05', amount: 95.00,  category: 'Bills',          description: 'Gas bill' },
  { id: 's21', date: '2025-12-28', amount: 62.30,  category: 'Food',           description: 'New Year\'s Eve groceries' },
  { id: 's22', date: '2025-12-24', amount: 180.00, category: 'Shopping',       description: 'Christmas gifts' },
  { id: 's23', date: '2025-12-20', amount: 28.00,  category: 'Transportation', description: 'Train tickets' },
  { id: 's24', date: '2025-12-15', amount: 49.99,  category: 'Entertainment',  description: 'Video game' },
];

export function buildSampleExpenses(): Expense[] {
  const now = new Date().toISOString();
  return SAMPLE_EXPENSES.map((e) => ({ ...e, createdAt: now, updatedAt: now }));
}
