import type { Expense } from '@/store/expenses';
import { sameDayInMonth, shiftMonth, toDateKey, toMonthKey } from '@/utils/format';

export function sortExpenses(list: Expense[]) {
  return [...list].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
  );
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Creates the monthly copies of recurring expenses that are due up to today.
 * Each template remembers the last month it generated, so deleting a copy is permanent.
 */
export function applyRecurring(list: Expense[], now = new Date()): Expense[] {
  const today = toDateKey(now);
  const currentMonth = toMonthKey(now);
  const additions: Expense[] = [];
  let changed = false;

  const next = list.map((expense) => {
    if (!expense.recurring) return expense;
    let through = expense.recurringThrough ?? expense.date.slice(0, 7);
    while (through < currentMonth) {
      const month = shiftMonth(through, 1);
      const date = sameDayInMonth(expense.date, month);
      if (date > today) break;
      additions.push({
        id: newId(),
        amount: expense.amount,
        category: expense.category,
        note: expense.note,
        date,
        createdAt: Date.now(),
        recurringSourceId: expense.id,
      });
      through = month;
    }
    if (through === expense.recurringThrough) return expense;
    changed = true;
    return { ...expense, recurringThrough: through };
  });

  return changed || additions.length ? sortExpenses([...next, ...additions]) : list;
}
