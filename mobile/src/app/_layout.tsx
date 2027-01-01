import { useEffect, useState } from "react";
import { clearLastTap, registerPush, routeOf, signOut, useLastTap } from "../push";
import { ActivityIndicator, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Session } from "@supabase/supabase-js";
import { hasSavedSignIn, sb } from "../supabase";
import { loadAll, store } from "../data";
import { friendlyError, t } from "../i18n";
import { Text } from "react-native";
import { Button } from "../ui/kit";
import { C } from "../theme";
import AuthScreen from "../screens/AuthScreen";

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [weak, setWeak] = useState(false);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { setErr(null); loadAll().then(() => setReady(true)).catch((e) => setErr(friendlyError(e))); };
  useEffect(() => { if (session) { setReady(false); load(); } }, [session?.user?.id]);
  // notifications: register this phone once signed in, and open the right screen when one is tapped
  const router = useRouter();
  const lastTap = useLastTap();
  useEffect(() => { if (ready && session) registerPush(); }, [ready, session?.user?.id]);
  useEffect(() => {
    if (!ready || !lastTap) return;
    const to = routeOf((lastTap.notification.request.content.data as any)?.url);
    if (to && to !== "/") router.push(to as any);
    clearLastTap();
  }, [ready, lastTap]);
  useEffect(() => {
    // Whoever signed in once stays signed in. Without internet the saved sign-in cannot be renewed,
    // so wait for the connection instead of showing the sign-in screen.
    let on = true;
    const slow = setTimeout(() => setWeak(true), 6000);
    (async () => {
      while (on) {
        const { data } = await sb.auth.getSession().catch(() => ({ data: { session: null } }));
        if (!on) return;
        if (data.session || !(await hasSavedSignIn())) { clearTimeout(slow); setSession(data.session); return; }
        setWeak(true);
        await new Promise((done) => setTimeout(done, 4000));
      }
    })();
    const { data } = sb.auth.onAuthStateChange((ev, s) => {
      if (!s && ev !== "SIGNED_OUT") return;
      if (!s) { store.profile = null; store.loaded = false; }
      setSession(s);
    });
    return () => { on = false; clearTimeout(slow); data.subscription.unsubscribe(); };
  }, []);
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {session === undefined ? (
        <View style={{ flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", padding: 24 }}>
          <ActivityIndicator color="#fff" />
          {weak && <Text style={{ marginTop: 18, textAlign: "center", color: "#fff", fontSize: 15, lineHeight: 24, writingDirection: "rtl" }}>{t("net_wait")}</Text>}
        </View>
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
