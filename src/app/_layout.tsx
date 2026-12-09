import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useTheme } from '@/hooks/use-theme';
import { ExpensesProvider, useExpenses } from '@/store/expenses';
import { PreferencesProvider, usePreferences, useResolvedColorScheme } from '@/store/preferences';

// Keep the splash up until saved data and theme preference have loaded (no empty-state or theme flash).
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PreferencesProvider>
        <ExpensesProvider>
          <AppShell />
        </ExpensesProvider>
      </PreferencesProvider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  const theme = useTheme();
  const scheme = useResolvedColorScheme();
  const prefs = usePreferences();
  const store = useExpenses();
  const ready = prefs.loaded && store.loaded;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.accent,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.border,
    },
  };

  if (!ready) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerTintColor: theme.accent,
          headerTitleStyle: { color: theme.text, fontWeight: '600' },
          headerStyle: { backgroundColor: theme.background },
          contentStyle: { backgroundColor: theme.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="expense" options={{ presentation: 'modal', title: 'Expense' }} />
        <Stack.Screen name="category" options={{ presentation: 'modal', title: 'Category' }} />
        <Stack.Screen name="currency" options={{ presentation: 'modal', title: 'Currency' }} />
      </Stack>
    </ThemeProvider>
  );
}
