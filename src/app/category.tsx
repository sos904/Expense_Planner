import { useLocalSearchParams } from 'expo-router';

import { CategoryForm } from '@/screens/category-form';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <CategoryForm key={id ?? 'new'} id={id} />;
}
