import { useLocalSearchParams } from 'expo-router';

import { ExpenseForm } from '@/screens/expense-form';

export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // key remounts the form if a different expense is opened in place
  return <ExpenseForm key={id ?? 'new'} id={id} />;
}
