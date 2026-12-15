import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import { T } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, Card, Wordmark } from "../ui/kit";

type Profile = { full_name?: string; role?: string; phone?: string };

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    sb.rpc("my_profile").then(({ data }) => setP((Array.isArray(data) ? data[0] : data) || {}));
  }, []);
  const isT = p?.role === "technician";
  const first = (p?.full_name || "").split(" ")[0];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.top, { paddingTop: insets.top + 16 }]}>
        <Wordmark light size={24} />
        <Text style={st.hello}>{T.hello} {first || "…"}</Text>
        {p && (
          <View style={[st.badge, isT && { backgroundColor: "rgba(25,201,138,.18)" }]}>
            <Text style={st.badgeText}>{isT ? T.acc_t : T.acc_c}</Text>
          </View>
        )}
      </View>
      <View style={{ paddingHorizontal: 18, marginTop: -28 }}>
        <Card>
          {!p ? <ActivityIndicator color={C.brand} /> : (
            <>
              <Text style={st.title}>{T.preview_title}</Text>
              <Text style={st.body}>{T.preview_body}</Text>
              {!!p.phone && <Text style={st.phone}>{p.phone}</Text>}
            </>
          )}
        </Card>
        <Button kind="outline" title={T.logout} loading={busy} onPress={async () => { setBusy(true); await sb.auth.signOut(); }} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 24, paddingBottom: 52, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, alignItems: "flex-end" },
  hello: { ...rtl, color: "#fff", fontSize: 28, fontWeight: "800", marginTop: 26, alignSelf: "stretch" },
  badge: { marginTop: 10, backgroundColor: "rgba(255,255,255,.1)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, flexDirection: row },
  badgeText: { color: C.brandBright, fontWeight: "700", fontSize: 13 },
  title: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text },
  body: { ...rtl, fontSize: 15, color: C.muted, lineHeight: 24, marginTop: 8 },
  phone: { color: C.text, fontWeight: "700", marginTop: 14, textAlign: "right", writingDirection: "ltr" },
});
