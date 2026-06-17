import { auth } from '@/configs/firebase-config';
import { Colors } from '@/constants/theme';
import { ThemeProvider } from '@/context/ThemeContext';
import useHideBottomBar from '@/hooks/use-hiden-bottom-bar';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold
} from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Layout goc cua app: load font, kiem tra dang nhap va dieu huong user.
  useHideBottomBar();
  const [loaded] = useFonts({
    'Nunito-Regular': Nunito_400Regular,
    'Nunito-SemiBold': Nunito_600SemiBold,
    'Nunito-Bold': Nunito_700Bold,
  });



  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const router = useRouter();
  const segments = useSegments();

  // Lang nghe trang thai dang nhap tu Firebase Auth.
  useEffect(() => {
    const subscriber = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setInitializing(false);
    });
    return subscriber;
  }, []);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // Auth guard: chua dang nhap thi ve login, da dang nhap thi vao tabs.
  useEffect(() => {
    if (initializing || !loaded) return;
    const inAuthGroup = segments[0] === 'auth';

    if (user && inAuthGroup) {
      router.replace('/(tabs)');
    } else if (!user && !inAuthGroup) {
      router.replace('/auth/login');
    }
  }, [user, initializing, loaded, segments, router]);

  if (initializing || !loaded) {
    return (
      <ThemeProvider>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Colors.light.tint} />
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <Head>
        <title>FindIt - Tìm đồ thất lạc nhanh hơn</title>
        <meta name="description" content="FindIt giúp đăng tin, tìm kiếm, nhắn tin và nhận thông báo về đồ vật thất lạc trong cộng đồng." />
        <meta name="keywords" content="FindIt, tìm đồ thất lạc, nhặt được đồ, lost and found, cộng đồng" />
        <meta property="og:title" content="FindIt - Tìm đồ thất lạc nhanh hơn" />
        <meta property="og:description" content="Ứng dụng hỗ trợ đăng tin, bản đồ, thông báo và chat cho đồ thất lạc." />
        <meta property="og:type" content="website" />
      </Head>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" />
      </Stack>
    </ThemeProvider>
  );
}
