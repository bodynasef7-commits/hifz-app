import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { F, useTheme } from '../lib/theme';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const t = useTheme();
  const [loaded, error] = useFonts({
    [F.quran]: require('../../assets/fonts/AmiriQuran-Regular.ttf'),
    [F.regular]: require('../../assets/fonts/IBMPlexSansArabic-Regular.ttf'),
    [F.medium]: require('../../assets/fonts/IBMPlexSansArabic-Medium.ttf'),
    [F.semibold]: require('../../assets/fonts/IBMPlexSansArabic-SemiBold.ttf'),
    [F.bold]: require('../../assets/fonts/IBMPlexSansArabic-Bold.ttf'),
  });
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(t.bg);
  }, [t.bg]);
  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.primary,
          headerTitleStyle: { color: t.ink, fontFamily: F.bold, fontSize: 17 },
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
          headerBackButtonDisplayMode: 'minimal',
          animation: 'slide_from_left',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="mushaf" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="surahs" options={{ title: 'الفهرس' }} />
        <Stack.Screen name="search" options={{ title: 'البحث' }} />
        <Stack.Screen name="test" options={{ title: 'اختبر حفظك' }} />
        <Stack.Screen name="mistakes" options={{ title: 'أخطائي' }} />
        <Stack.Screen name="progress" options={{ title: 'تقدمي' }} />
        <Stack.Screen name="settings" options={{ title: 'الإعدادات' }} />
        <Stack.Screen name="summary/[id]" options={{ title: 'نتيجة التسميع', presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
