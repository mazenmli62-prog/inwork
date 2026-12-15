import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import { jobName, reqLines, jobType, jtFactors, optIdx } from "../data";
import { money, t, numD } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";

// Phase 2: the request as sent. Live offers arrive in phase 3.
export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [r, setR] = useState<any>(null);
  useEffect(() => {
    sb.from("requests").select("*").eq("id", id).single().then(({ data }) => setR(data));
    const ch = sb.channel("req-" + id)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: `id=eq.${id}` }, (p) => setR(p.new))
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id]);
  if (!r) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={C.brand} /></View>;
  const lines = reqLines(r);
  const when = t("when_" + r.when_text) + (r.time_slot && r.time_slot !== "any" && r.when_text !== "now" ? " • " + t("slot_" + r.time_slot) : "");
  const specs = lines
    ? lines.map((l, i) => { const j = jobType(l.j); return `${numD(i + 1)}. ${j?.name_ar || ""} — ${jtFactors(j).map((f) => f.o[optIdx(f, l.a)].ar).join(" • ")}`; })
    : jtFactors(jobType(r.job_type_id)).map((f) => `${f.q_ar}: ${f.o[optIdx(f, r.answers)].ar}`);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
      <View style={[st.top, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.replace("/")} style={st.back} hitSlop={8}><Icon name="arrow-right" size={22} color="#fff" /></Pressable>
        <View style={st.radar}><View style={st.ring2} /><View style={st.ring1} /><View style={st.core}><Icon name="magnify" size={30} color="#fff" /></View></View>
        <Text style={st.h1}>{r.status === "open" ? t("req_sent") : t("st_" + r.status)}</Text>
        {r.status === "open" && <Text style={st.sub}>{t("req_sent_sub")}</Text>}
      </View>
      <View style={{ paddingHorizontal: 16, marginTop: -26 }}>
        <View style={st.card}>
          <View style={st.head}>
            <SvcIcon k={r.service} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={st.title}>{jobName(r)}</Text>
              <Text style={st.muted}>{when}</Text>
            </View>
          </View>
          {specs.length > 0 && <View style={st.specs}>{specs.map((s, i) => <Text key={i} style={st.spec}>{s}</Text>)}</View>}
          {!!r.description && <Text style={st.desc}>{r.description}</Text>}
          <View style={st.row}><Icon name="map-marker" size={18} color={C.muted} /><Text style={st.rowText}>{r.address}</Text></View>
          <View style={st.priceRow}>
            <Text style={st.muted}>{t("service_price")}</Text>
            <Text style={st.price}>{money(r.offered_price)}</Text>
          </View>
          {r.market_price > r.offered_price && <Text style={st.save}>{t("you_save", { n: money(r.market_price - r.offered_price) })}</Text>}
        </View>
        <View style={st.soon}><Icon name="clock-outline" size={18} color={C.warn} /><Text style={st.soonText}>{t("offers_soon")}</Text></View>
        <Button kind="outline" title={t("back_home")} onPress={() => router.replace("/")} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 22, paddingBottom: 52, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, alignItems: "center" },
  back: { alignSelf: "flex-end", width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  radar: { width: 120, height: 120, alignItems: "center", justifyContent: "center", marginTop: 6 },
  ring2: { position: "absolute", width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: "rgba(25,201,138,.18)" },
  ring1: { position: "absolute", width: 90, height: 90, borderRadius: 45, borderWidth: 2, borderColor: "rgba(25,201,138,.35)" },
  core: { width: 62, height: 62, borderRadius: 31, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  h1: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 14, textAlign: "center" },
  sub: { color: "#B6C2D3", fontSize: 15, marginTop: 8, textAlign: "center", lineHeight: 23, writingDirection: "rtl" },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 18, shadowColor: "#0B1526", shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  head: { flexDirection: row, alignItems: "center", gap: 12 },
  title: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 13, color: C.muted, marginTop: 2 },
  specs: { marginTop: 14, backgroundColor: C.bg, borderRadius: R.sm, padding: 12, gap: 4 },
  spec: { ...rtl, fontSize: 13.5, color: C.text },
  desc: { ...rtl, fontSize: 14, color: C.text, marginTop: 12, lineHeight: 21 },
  row: { flexDirection: row, alignItems: "flex-start", gap: 6, marginTop: 12 },
  rowText: { ...rtl, flex: 1, fontSize: 14, color: C.text, lineHeight: 20 },
  priceRow: { flexDirection: row, justifyContent: "space-between", alignItems: "center", marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line },
  price: { fontSize: 22, fontWeight: "900", color: C.ink },
  save: { textAlign: "left", fontSize: 12.5, color: C.brandDark, fontWeight: "700", marginTop: 4 },
  soon: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 14, marginTop: 14 },
  soonText: { ...rtl, flex: 1, fontSize: 13.5, color: C.warn, lineHeight: 20 },
});
