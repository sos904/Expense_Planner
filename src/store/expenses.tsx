import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import {
  DefaultCategories,
  FALLBACK_CATEGORY_ID,
  normalizeCategory,
  type Category,
} from '@/constants/categories';
import { applyRecurring, newId, sortExpenses } from '@/utils/recurring';

export type Expense = {
  id: string;
  /** Integer cents. */
  amount: number;
  /** References Category.id */
  category: string;
  note: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  createdAt: number;
  /** When true this expense repeats every month on the same day. */
  recurring?: boolean;
  /** Last month (YYYY-MM) a copy was generated for. Only set on recurring templates. */
  recurringThrough?: string;
  /** For generated copies: the id of the recurring template they came from. */
  recurringSourceId?: string;
};

export type ExpenseInput = Pick<Expense, 'amount' | 'category' | 'note' | 'date'> & { recurring?: boolean };

type StoreContextValue = {
  loaded: boolean;
  expenses: Expense[];
  addExpense: (input: ExpenseInput) => void;
  updateExpense: (id: string, input: ExpenseInput) => void;
  deleteExpense: (id: string) => void;
  /** Re-inserts a deleted expense as-is (for undo). */
  restoreExpense: (expense: Expense) => void;

  categories: Category[];
  getCategory: (id: string) => Category;
  addCategory: (input: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, changes: Partial<Omit<Category, 'id'>>) => void;
  /** Deletes a category and moves its expenses to "Other". */
  deleteCategory: (id: string) => void;

  /** Monthly budget in cents, or null when not set. */
  budget: number | null;
  setBudget: (cents: number | null) => void;

  /** Deletes every expense, custom category and the budget. */
  resetAll: () => void;
};

const KEYS = {
  expenses: 'expenses:v1',
  categories: 'categories:v1',
  budget: 'budget:v1',
};

const StoreContext = createContext<StoreContextValue | null>(null);


function usePersisted<T>(key: string, value: T, loaded: boolean) {
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(key, JSON.stringify(value)).catch((error) =>
      console.warn(`Failed to save ${key}`, error)
    );
  }, [key, value, loaded]);
}

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>(DefaultCategories);
  const [budget, setBudget] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.multiGet([KEYS.expenses, KEYS.categories, KEYS.budget])
      .then(([[, rawExpenses], [, rawCategories], [, rawBudget]]) => {
        if (rawExpenses) setExpenses(applyRecurring(sortExpenses(JSON.parse(rawExpenses))));
        if (rawCategories) setCategories(JSON.parse(rawCategories).map(normalizeCategory));
        if (rawBudget) setBudget(JSON.parse(rawBudget));
      })
      .catch((error) => console.warn('Failed to load data', error))
      .finally(() => setLoaded(true));
  }, []);

  // Catch up on recurring expenses when the app returns to the foreground (e.g. on a new month).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setExpenses((list) => applyRecurring(list));
    });
    return () => sub.remove();
  }, []);

  usePersisted(KEYS.expenses, expenses, loaded);
  usePersisted(KEYS.categories, categories, loaded);
  usePersisted(KEYS.budget, budget, loaded);

  const fallback =
    categories.find((c) => c.id === FALLBACK_CATEGORY_ID) ??
    DefaultCategories.find((c) => c.id === FALLBACK_CATEGORY_ID)!;

  const value: StoreContextValue = {
    loaded,
    expenses,
    addExpense: (input) =>
      setExpenses((list) =>
        applyRecurring(sortExpenses([...list, { ...input, id: newId(), createdAt: Date.now() }]))
      ),
    updateExpense: (id, input) =>
      setExpenses((list) =>
        applyRecurring(
          sortExpenses(
            list.map((e) => {
              if (e.id !== id) return e;
              const updated: Expense = { ...e, ...input };
              // Start the series fresh when recurrence is switched on; keep progress when editing
              // an existing series so already-generated months aren't created twice.
              if (!input.recurring || !e.recurring) updated.recurringThrough = undefined;
              return updated;
            })
          )
        )
      ),
    deleteExpense: (id) => setExpenses((list) => list.filter((e) => e.id !== id)),
    restoreExpense: (expense) =>
      setExpenses((list) => (list.some((e) => e.id === expense.id) ? list : sortExpenses([...list, expense]))),

    categories,
    getCategory: (id) => categories.find((c) => c.id === id) ?? fallback,
    addCategory: (input) => setCategories((list) => [...list, { ...input, id: newId() }]),
    updateCategory: (id, changes) =>
      setCategories((list) => list.map((c) => (c.id === id ? { ...c, ...changes } : c))),
    deleteCategory: (id) => {
      if (id === FALLBACK_CATEGORY_ID) return;
      setCategories((list) => list.filter((c) => c.id !== id));
      setExpenses((list) =>
        list.map((e) => (e.category === id ? { ...e, category: FALLBACK_CATEGORY_ID } : e))
      );
    },

    budget,
    setBudget,

    resetAll: () => {
      setExpenses([]);
      setCategories(DefaultCategories);
      setBudget(null);
    },
  };

  return <StoreContext value={value}>{children}</StoreContext>;
}

export function useExpenses() {
  const ctx = use(StoreContext);
  if (!ctx) throw new Error('useExpenses must be used inside ExpensesProvider');
  return ctx;
}
