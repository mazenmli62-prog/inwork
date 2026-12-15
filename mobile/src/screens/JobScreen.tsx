import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import { jobName, qtyDesc, whenText } from "../data";
import { money, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";

// Phase 3: the agreed job, as the technician sees it. Navigation, chat and parts come in phase 4.
export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [r, setR] = useState<any>(null);
  useEffect(() => {
    const load = () => sb.from("requests").select("*").eq("id", id).single().then(({ data }) => setR(data));
    load();
    const ch = sb.channel("job-" + id).on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: `id=eq.${id}` }, load).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id]);
  if (!r) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.brand} /></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
      <View style={[st.top, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.replace("/")} style={st.back} hitSlop={8}><Icon name="arrow-right" size={22} color="#fff" /></Pressable>
        <View style={st.okIc}><Icon name="check-bold" size={30} color="#fff" /></View>
        <Text style={st.h1}>{t("customer_accepted")}</Text>
      </View>
      <View style={{ paddingHorizontal: 16, marginTop: -24 }}>
        <View style={st.card}>
          <View style={st.head}>
            <SvcIcon k={r.service} size={44} />
            <View style={{ flex: 1 }}><Text style={st.title}>{jobName(r)}</Text><Text style={st.muted}>{whenText(r)}{qtyDesc(r) ? " • " + qtyDesc(r) : ""}</Text></View>
          </View>
          <View style={st.row}><Icon name="map-marker" size={18} color={C.muted} /><Text style={st.rowText}>{r.address}</Text></View>
          <View style={st.priceRow}><Text style={st.muted}>{t("job_value")}</Text><Text style={st.price}>{money(r.final_price || r.offered_price)}</Text></View>
          <View style={st.status}><Text style={st.statusText}>{t("st_" + r.status)}</Text></View>
        </View>
        <View style={st.soon}><Icon name="clock-outline" size={18} color={C.warn} /><Text style={st.soonText}>{t("job_soon")}</Text></View>
        <Button kind="outline" title={t("back_home")} onPress={() => router.replace("/")} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 20, paddingBottom: 48, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, alignItems: "center" },
  back: { alignSelf: "flex-end", width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  okIc: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", marginTop: 4 },
  h1: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 12, textAlign: "center" },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 18, shadowColor: "#0B1526", shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  head: { flexDirection: row, alignItems: "center", gap: 12 },
  title: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 13, color: C.muted, marginTop: 2 },
  row: { flexDirection: row, alignItems: "flex-start", gap: 6, marginTop: 14 },
  rowText: { ...rtl, flex: 1, fontSize: 14, color: C.text, lineHeight: 20 },
  priceRow: { flexDirection: row, justifyContent: "space-between", alignItems: "center", marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line },
  price: { fontSize: 22, fontWeight: "900", color: C.ink },
  status: { alignSelf: "flex-end", backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginTop: 12 },
  statusText: { color: C.brandDark, fontWeight: "800", fontSize: 13 },
  soon: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 12, marginTop: 14 },
  soonText: { ...rtl, flex: 1, fontSize: 13, color: C.warn, lineHeight: 20 },
});
