import { useEffect, useState } from "react";
import { registerPush, routeOf, signOut } from "../push";
import { ActivityIndicator, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Session } from "@supabase/supabase-js";
import { sb } from "../supabase";
import { loadAll, store } from "../data";
import { friendlyError } from "../i18n";
import { Text } from "react-native";
import { Button } from "../ui/kit";
import { C } from "../theme";
import AuthScreen from "../screens/AuthScreen";

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { setErr(null); loadAll().then(() => setReady(true)).catch((e) => setErr(friendlyError(e))); };
  useEffect(() => { if (session) { setReady(false); load(); } }, [session?.user?.id]);
  // notifications: register this phone once signed in, and open the right screen when one is tapped
  const router = useRouter();
  const lastTap = Notifications.useLastNotificationResponse();
  useEffect(() => { if (ready && session) registerPush(); }, [ready, session?.user?.id]);
  useEffect(() => {
    if (!ready || !lastTap) return;
    const to = routeOf((lastTap.notification.request.content.data as any)?.url);
    if (to && to !== "/") router.push(to as any);
    Notifications.clearLastNotificationResponseAsync().catch(() => {});
  }, [ready, lastTap]);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => {
      if (!s) { store.profile = null; store.loaded = false; }
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {session === undefined ? (
        <View style={{ flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#fff" /></View>
      ) : !session ? (
        <AuthScreen />
      ) : err ? (
        <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: C.bg }}>
          <Text style={{ textAlign: "center", color: C.text, fontSize: 16, writingDirection: "rtl" }}>{err}</Text>
          <Button title="إعادة المحاولة" onPress={load} />
          <Button kind="link" title="تسجيل الخروج" onPress={() => signOut()} />
        </View>
      ) : !ready ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.brand} /></View>
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: "slide_from_left" }} />
      )}
    </SafeAreaProvider>
  );
}
