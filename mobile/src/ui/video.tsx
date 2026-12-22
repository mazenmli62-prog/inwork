import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text } from "react-native";
import { sb } from "../supabase";
import { t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Icon } from "./svc";
import { notice } from "./confirm";

// the customer's video of the problem: private, opened with a link that works for one hour
export function VideoButton({ path }: { path?: string | null }) {
  const [busy, setBusy] = useState(false);
  if (!path) return null;
  const open = async () => {
    setBusy(true);
    const { data, error } = await sb.storage.from("videos").createSignedUrl(path, 3600);
    setBusy(false);
    if (error || !data?.signedUrl) { notice(t("video_open_err")); return; }
    Linking.openURL(data.signedUrl);
  };
  return (
    <Pressable onPress={open} style={st.btn} accessibilityRole="button">
      {busy ? <ActivityIndicator size="small" color={C.brandDark} /> : <Icon name="play-circle" size={22} color={C.brandDark} />}
      <Text style={st.text}>{t("video_watch")}</Text>
    </Pressable>
  );
}
const st = StyleSheet.create({
  btn: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 10 },
  text: { ...rtl, flex: 1, fontSize: 14, fontWeight: "700", color: C.brandDark },
});
