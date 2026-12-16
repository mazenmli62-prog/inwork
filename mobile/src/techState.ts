import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { AppState, Platform } from "react-native";
import { sb } from "./supabase";
import { store } from "./data";

// Technician availability: online flag, location shared every ~20 s, presence ping every 3 minutes.
let watch: Location.LocationSubscription | null = null;
let presence: ReturnType<typeof setInterval> | null = null;
let lastSave = 0;
export let lastLoc: { lat: number; lng: number } | null = null;
// live position for the customer's map: a broadcast every 5 seconds while the technician heads over
let track: { reqId: string | null; ch: any; beat: any } = { reqId: null, ch: null, beat: null };
export function startBroadcast(reqId: string) {
  if (track.reqId === reqId && track.ch) return;
  stopBroadcast();
  track.reqId = reqId;
  track.ch = sb.channel("track-" + reqId, { config: { broadcast: { self: false, ack: false } } }).subscribe();
  startSharing();
  const send = () => { if (track.ch && lastLoc) track.ch.send({ type: "broadcast", event: "pos", payload: { lat: lastLoc.lat, lng: lastLoc.lng, ts: Date.now() } }); };
  setTimeout(send, 800);
  track.beat = setInterval(send, 5000);
}
export function stopBroadcast() {
  if (track.beat) clearInterval(track.beat);
  if (track.ch) sb.removeChannel(track.ch);
  track = { reqId: null, ch: null, beat: null };
}
export const skipped = new Set<string>();

export async function isOnline() { return (await AsyncStorage.getItem("online")) === "1"; }

export async function currentPos() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") throw new Error("loc_denied");
  const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { lat: p.coords.latitude, lng: p.coords.longitude };
}

async function savePos(lat: number, lng: number) {
  lastLoc = { lat, lng };
  const p = store.profile; if (!p) return;
  p.lat = lat; p.lng = lng;
  await sb.from("profiles").update({ lat, lng, online: true }).eq("id", p.id);
}

export async function startSharing() {
  if (watch || Platform.OS === "web") return;
  try {
    watch = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 4000 }, (pos) => {
      lastLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (Date.now() - lastSave < 20000) return;
      lastSave = Date.now();
      savePos(pos.coords.latitude, pos.coords.longitude).catch(() => {});
    });
  } catch { /* permission missing: the toggle asks again */ }
  if (!presence) {
    presence = setInterval(() => { if (AppState.currentState === "active") sb.rpc("touch_presence").then(() => {}, () => {}); }, 3 * 60 * 1000);
    sb.rpc("touch_presence").then(() => {}, () => {});
  }
}
export function stopSharing() {
  stopBroadcast();
  watch?.remove(); watch = null;
  if (presence) clearInterval(presence); presence = null;
}

export async function goOnline() {
  const { lat, lng } = await currentPos();
  await savePos(lat, lng);
  await AsyncStorage.setItem("online", "1");
  await startSharing();
}
export async function goOffline() {
  await AsyncStorage.setItem("online", "0");
  stopSharing();
  if (store.profile) { store.profile.online = false; await sb.from("profiles").update({ online: false }).eq("id", store.profile.id); }
}
