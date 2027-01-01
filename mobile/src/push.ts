import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { sb } from "./supabase";

// Push notifications for the mobile app: the device token is saved for the signed-in user,
// and the server sends through the Expo push service (see the "push" edge function).
let myToken: string | null = null;
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// last tapped notification (not available on the web preview)
export const useLastTap: () => Notifications.NotificationResponse | null | undefined =
  Platform.OS === "web" ? () => null : Notifications.useLastNotificationResponse;
export const clearLastTap = () => (Platform.OS === "web" ? Promise.resolve() : Notifications.clearLastNotificationResponseAsync().catch(() => {}));

// show notifications even while the app is open
if (Platform.OS !== "web") Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function registerPush(): Promise<"ok" | "denied" | "unsupported"> {
  // remote push is not available in Expo Go on Android, nor on simulators or the web
  if (Platform.OS === "web" || !Device.isDevice || (inExpoGo && Platform.OS === "android")) return "unsupported";
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "الطلبات والتحديثات",
        importance: Notifications.AndroidImportance.HIGH,
        sound: "default",
        vibrationPattern: [0, 250, 150, 250],
        lightColor: "#0EA371",
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return "denied";
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    let token: string | null = null;
    for (let i = 0; i < 3 && !token; i++) {
      try { token = (await Notifications.getExpoPushTokenAsync({ projectId })).data; }
      catch { await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
    }
    if (!token) return "unsupported";
    myToken = token;
    await sb.rpc("save_push_token", { p_token: token, p_platform: Platform.OS });
    return "ok";
  } catch {
    return "unsupported";
  }
}

// sign out on this phone and stop its notifications for that account
export async function signOut() {
  try { if (myToken) await sb.rpc("drop_push_token", { p_token: myToken }); } catch {}
  myToken = null;
  await sb.auth.signOut({ scope: "local" });   // this phone only: the other devices stay signed in
}

// the server sends web-style links (#/req/…); map them to app screens
export function routeOf(url?: string | null): string | null {
  const m = String(url || "").match(/#\/(req|job|chat)\/([\w-]+)/);
  if (m) return `/${m[1]}/${m[2]}`;
  return url ? "/" : null;
}
