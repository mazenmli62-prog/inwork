import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { sb } from "../supabase";
import { FREE, jobName, qtyText, store } from "../data";
import { money, num, numD, t, timeAgo } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Icon, SvcIcon } from "../ui/svc";
import { Head } from "../ui/head";
import { Kpi, StatusBadge } from "../ui/tabs";

const DAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

export default function TechEarnings() {
  const router = useRouter();
  const p = store.profile!;
  const [all, setAll] = useState<any[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*").eq("technician_id", p.id).order("created_at", { ascending: false }).limit(300);
    setAll(data || []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const list = all || [];
  const done = list.filter((r) => r.status === "done");
  const net = (r: any) => Number(r.final_price || 0) - Number(r.commission || 0);
  const at = (r: any) => new Date(r.done_at || r.created_at);
  const sod = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const today = sod(new Date());
  const weekStart = new Date(today.getTime() - 6 * 864e5);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const sum = (arr: any[], f: (r: any) => number) => arr.reduce((s, r) => s + f(r), 0);
  const days = [...Array(7)].map((_, i) => { const d = new Date(weekStart.getTime() + i * 864e5); return { d, v: sum(done.filter((r) => sod(at(r)).getTime() === d.getTime()), net) }; });
  const max = Math.max(1, ...days.map((x) => x.v));
  const started = list.filter((r) => r.status !== "cancelled").length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <Head title={t("earnings")}>
        <View style={st.heroRow}>
          <View><Text style={st.lbl}>{t("this_week")}</Text><Text style={st.big}>{money(sum(done.filter((r) => at(r) >= weekStart), net))}</Text></View>
          <View style={{ alignItems: "flex-start" }}><Text style={st.lbl}>{t("this_month")}</Text><Text style={st.mid}>{money(sum(done.filter((r) => at(r) >= monthStart), net))}</Text></View>
        </View>
        <View style={st.bars}>
          {days.map((x, i) => (
            <View key={i} style={st.col}>
              <Text style={st.bv}>{x.v ? num(Math.round(x.v)) : ""}</Text>
              <View style={st.track}><View style={[st.fill, { height: `${Math.max(4, (x.v / max) * 100)}%` }, i === 6 && { backgroundColor: C.brandBright }]} /></View>
              <Text style={[st.bl, i === 6 && { color: "#fff" }]}>{DAYS[x.d.getDay()]}</Text>
            </View>
          ))}
        </View>
        <Text style={st.lbl}>{t("last7")} • {t("net_earn")}</Text>
      </Head>
      <View style={{ padding: 16 }}>
        <View style={st.kpis}>
          <Kpi value={money(sum(done, net))} label={`${t("all_time")} • ${t("net_earn")}`} />
          <Kpi value={done.length ? money(sum(done, net) / Math.max(1, done.filter((r) => !r.quote_only).length)) : "—"} label={t("avg_job")} />
          <Kpi value={"★ " + numD(Number(p.rating_avg || 0).toFixed(1))} label={`${t("rating")} (${num(p.rating_count || 0)})`} />
          <Kpi value={started && done.length ? numD(Math.round((done.length / started) * 100)) + "٪" : "—"} label={t("completion")} />
          <Kpi value={money(sum(done, (r) => Number(r.final_price || 0)))} label={t("gross")} />
          {!FREE() && <Kpi value={money(sum(done, (r) => Number(r.commission || 0)))} label={t("fees")} />}
        </View>
        <Text style={st.h2}>{t("nav_jobs")}</Text>
        {all && !list.length && <View style={st.empty}><Icon name="toolbox-outline" size={44} color="#CBD5E1" /><Text style={st.muted}>{t("no_jobs")}</Text></View>}
        {list.map((r) => (
          <Pressable key={r.id} onPress={() => router.push({ pathname: "/job/[id]", params: { id: r.id } })} style={st.item}>
            <SvcIcon k={r.service} size={42} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={st.rowB}><Text style={st.title} numberOfLines={1}>{jobName(r)}</Text><StatusBadge status={r.status} /></View>
              <View style={st.rowB}><Text style={st.muted}>{timeAgo(r.created_at)}{qtyText(r) ? " • " + qtyText(r) : ""}</Text><Text style={st.price}>{r.quote_only ? t("q_tag") : money(r.final_price || 0)}</Text></View>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  heroRow: { flexDirection: row, justifyContent: "space-between", alignItems: "flex-end", marginTop: 14 },
  lbl: { ...rtl, color: "#9FB0C6", fontSize: 12.5 },
  big: { ...rtl, color: "#fff", fontSize: 30, fontWeight: "900" },
  mid: { color: "#7FE0B8", fontSize: 19, fontWeight: "900" },
  bars: { flexDirection: row, height: 130, gap: 6, marginTop: 16, marginBottom: 6 },
  col: { flex: 1, alignItems: "center", gap: 4 },
  bv: { fontSize: 10, color: "#9FB0C6", height: 13 },
  track: { flex: 1, width: "70%", justifyContent: "flex-end" },
  fill: { width: "100%", borderRadius: 6, backgroundColor: "rgba(127,224,184,.45)" },
  bl: { fontSize: 10.5, color: "#9FB0C6" },
  kpis: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  h2: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text, marginTop: 20, marginBottom: 4 },
  item: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginTop: 10, borderWidth: 1, borderColor: "#EDF1F5" },
  rowB: { flexDirection: row, alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { ...rtl, flex: 1, fontSize: 15, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, flexShrink: 1 },
  price: { fontSize: 15, fontWeight: "900", color: C.ink },
  empty: { alignItems: "center", gap: 10, paddingVertical: 30 },
});
