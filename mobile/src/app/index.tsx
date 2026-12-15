import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { sb } from "../supabase";
import { C } from "../theme";
import AuthScreen from "../screens/AuthScreen";
import HomeScreen from "../screens/HomeScreen";

export default function Gate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) {
    return <View style={{ flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#fff" /></View>;
  }
  return session ? <HomeScreen /> : <AuthScreen />;
}
