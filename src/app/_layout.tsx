import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C, F } from '../lib/theme';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [loaded, error] = useFonts({ [F.quran]: require('../../assets/fonts/AmiriQuran-Regular.ttf') });
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.primary,
          headerTitleStyle: { color: C.ink, fontWeight: '700' },
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="index" options={{ title: 'تسميع' }} />
        <Stack.Screen name="mushaf" options={{ headerShown: false }} />
        <Stack.Screen name="surahs" options={{ title: 'الفهرس' }} />
        <Stack.Screen name="search" options={{ title: 'البحث' }} />
        <Stack.Screen name="test" options={{ title: 'اختبر حفظك' }} />
        <Stack.Screen name="mistakes" options={{ title: 'أخطائي' }} />
        <Stack.Screen name="progress" options={{ title: 'تقدمي' }} />
        <Stack.Screen name="settings" options={{ title: 'الإعدادات' }} />
        <Stack.Screen name="summary/[id]" options={{ title: 'نتيجة التسميع' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
