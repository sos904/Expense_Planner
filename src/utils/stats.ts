import type { Category } from '@/constants/categories';
import type { Expense } from '@/store/expenses';
import { daysInMonth, shiftMonth } from '@/utils/format';

/** Share of a budget at which it's flagged amber. */
export const BUDGET_WARNING_RATIO = 0.85;

export function sumMonth(expenses: Expense[], monthKey: string) {
  let total = 0;
  for (const e of expenses) if (e.date.startsWith(monthKey)) total += e.amount;
  return total;
}

/** Cents spent per category in a month. */
export function spendByCategory(expenses: Expense[], monthKey: string) {
  const map = new Map<string, { amount: number; count: number }>();
  for (const e of expenses) {
    if (!e.date.startsWith(monthKey)) continue;
    const entry = map.get(e.category) ?? { amount: 0, count: 0 };
    entry.amount += e.amount;
    entry.count += 1;
    map.set(e.category, entry);
  }
  return map;
}

/**
 * Month-end projection at the current daily pace, and how much can still be spent per day
 * (including today) to stay within budget. Only meaningful for the current month.
 */
export function monthPace(total: number, monthKey: string, now: Date, budget: number | null) {
  const days = daysInMonth(monthKey);
  const elapsed = now.getDate();
  const daysLeft = days - elapsed + 1;
  const projected = elapsed > 0 ? Math.round((total / elapsed) * days) : total;
  const safePerDay = budget ? Math.max(0, Math.floor((budget - total) / daysLeft)) : null;
  return { projected, safePerDay, daysLeft };
}

/** Totals for the `count` months ending at `monthKey`, oldest first. */
export function monthlyTotals(expenses: Expense[], monthKey: string, count: number) {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(monthKey, i - count + 1));
  const totals = new Map(months.map((m) => [m, 0]));
  for (const e of expenses) {
    const m = e.date.slice(0, 7);
    const current = totals.get(m);
    if (current !== undefined) totals.set(m, current + e.amount);
  }
  return months.map((month) => ({ month, total: totals.get(month)! }));
}

export type BudgetAlert = { category: Category; spent: number; budget: number; ratio: number };

/** Categories this month that are close to or over their own limit, worst first. */
export function categoryBudgetAlerts(expenses: Expense[], categories: Category[], monthKey: string) {
  const spend = spendByCategory(expenses, monthKey);
  const alerts: BudgetAlert[] = [];
  for (const category of categories) {
    if (!category.budget) continue;
    const spent = spend.get(category.id)?.amount ?? 0;
    const ratio = spent / category.budget;
    if (ratio >= BUDGET_WARNING_RATIO) alerts.push({ category, spent, budget: category.budget, ratio });
  }
  return alerts.sort((a, b) => b.ratio - a.ratio);
}

export type RecentTemplate = Pick<Expense, 'amount' | 'category' | 'note'>;

/** Distinct recent expenses (by note + category) to offer as one-tap fills in the form. */
export function recentTemplates(expenses: Expense[], limit = 6): RecentTemplate[] {
  const seen = new Set<string>();
  const result: RecentTemplate[] = [];
  // expenses are kept newest first
  for (const e of expenses) {
    if (!e.note) continue;
    const key = `${e.note.toLowerCase()}|${e.category}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ amount: e.amount, category: e.category, note: e.note });
    if (result.length >= limit) break;
  }
  return result;
}
