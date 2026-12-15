import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config";

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// keep the session fresh only while the app is in the foreground
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (s) => {
    if (s === "active") sb.auth.startAutoRefresh();
    else sb.auth.stopAutoRefresh();
  });
}

// accounts are keyed by phone; same convention as the web app
export const phoneToEmail = (p: string) => `${p}@sanay3y.app`;
export const normPhone = (p: string) => {
  let d = String(p || "")
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/[^\d]/g, "");
  d = d.replace(/^0020/, "0").replace(/^20(?=1\d{9}$)/, "0");
  if (/^1\d{9}$/.test(d)) d = "0" + d;
  return d;
};
