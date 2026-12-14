import type { ExpoConfig } from 'expo/config';

// One bundle id / package name: the Quran Lab keys are issued for it, so it must not change
// (and must not be changed when re-signing in KSign).
const APP_ID = 'com.hifzapp.tasmee';

const config: ExpoConfig = {
  name: 'تسميع',
  slug: 'hifz-app',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'tasmee',
  ios: {
    bundleIdentifier: APP_ID,
    supportsTablet: true,
    infoPlist: {
      NSMicrophoneUsageDescription:
        'التطبيق بيسمع تلاوتك على الجهاز نفسه عشان يتابعك ويعلّم الأخطاء. الصوت مابيطلعش من موبايلك.',
      CFBundleDevelopmentRegion: 'ar',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: APP_ID,
    permissions: ['android.permission.RECORD_AUDIO'],
    adaptiveIcon: {
      backgroundColor: '#0F5132',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    ['expo-font', { fonts: ['./assets/fonts/AmiriQuran-Regular.ttf'] }],
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#FBF8F1', dark: { backgroundColor: '#111311' } },
    ],
    './plugins/withQuranLabEmbed',
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 26,
          // Release builds shrink code with R8. WorkManager (used by the Quran Lab SDK) finds its Room
          // database class by name at startup, so a renamed class crashes the app before it opens.
          extraProguardRules: [
            '-keep class androidx.work.** { *; }',
            '-keep class androidx.room.** { *; }',
            '-keep class * extends androidx.room.RoomDatabase { *; }',
            '-keepnames class * extends androidx.room.RoomDatabase',
            '-keep class ai.quranlab.** { *; }',
            '-keep class expo.modules.recitation.** { *; }',
          ].join('\n'),
        },
        ios: { deploymentTarget: '16.4' },
      },
    ],
  ],
  experiments: { typedRoutes: false },
  extra: {
    // Filled at build time from CI secrets; empty in a local dev build until you set them.
    quranLabKeyIos: process.env.QURANLAB_IOS_KEY ?? '',
    quranLabKeyAndroid: process.env.QURANLAB_ANDROID_KEY ?? '',
  },
};

export default config;
