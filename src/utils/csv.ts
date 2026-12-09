import type { Category } from '@/constants/categories';
import type { Expense } from '@/store/expenses';

function escapeCell(value: string) {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function expensesToCsv(expenses: Expense[], getCategory: (id: string) => Category, currency: string) {
  const header = ['Date', 'Category', 'Note', `Amount (${currency})`, 'Repeats monthly'];
  const rows = [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((e) => [
      e.date,
      getCategory(e.category).label,
      e.note,
      (e.amount / 100).toFixed(2),
      e.recurring || e.recurringSourceId ? 'yes' : '',
    ]);
  return [header, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

export function csvFileName() {
  const stamp = new Date().toISOString().slice(0, 10);
  return `expenses-${stamp}.csv`;
}
