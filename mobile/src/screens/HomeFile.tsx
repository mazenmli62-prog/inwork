import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { sb } from "../supabase";
import { jobName, jobType, jtName, profilesMap, qtyText, store } from "../data";
import { cnt, fmtDate, money, monthYear, num, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { guaranteeEnd } from "../job";
import { Button, Chip } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Head } from "../ui/head";

// Everything done in the customer's home: history, guarantees and the maintenance that comes next.
export default function HomeFile({ goHome }: { goHome: () => void }) {
  const router = useRouter();
  const [reqs, setReqs] = useState<any[] | null>(null);
  const [techs, setTechs] = useState<Record<string, any>>({});
  const [filter, setFilter] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*").eq("customer_id", store.profile!.id).order("created_at", { ascending: false }).limit(300);
    const list = data || [];
    setTechs(await profilesMap(list.filter((r: any) => r.status === "done").map((r: any) => r.technician_id)));
    setReqs(list);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const all = reqs || [];
  const now = new Date();
  const done = all.filter((r) => r.status === "done").sort((x, y) => +new Date(y.done_at || y.created_at) - +new Date(x.done_at || x.created_at));
  const spent = done.reduce((s, r) => s + Number(r.final_price || 0), 0);
  const saved = done.reduce((s, r) => s + Math.max(0, Number(r.market_price || 0) - Number(r.final_price || 0)), 0);
  const activeG = done.filter((r) => { const g = guaranteeEnd(r); return g && g > now; });
  const maint = done.map((r) => {
    const jt: any = jobType(r.job_type_id);
    if (!jt || !jt.remind_months || !r.done_at) return null;
    if (all.find((z) => z.job_type_id === r.job_type_id && new Date(z.created_at) > new Date(r.done_at))) return null;
    const due = new Date(r.done_at); due.setMonth(due.getMonth() + jt.remind_months);
    return { r, jt, due };
  }).filter(Boolean).sort((a: any, b: any) => a.due - b.due) as { r: any; jt: any; due: Date }[];
  const addrs = [...new Set(done.map((r) => (r.address || "").split("،")[0].trim()).filter(Boolean))];
  const shown = done.filter((r) => !filter || (r.address || "").startsWith(filter));
  let lastKey = "";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <Head title={t("house_sub")} sub={t("house_t")}>
        <View style={st.stats}>
          {[[num(done.length), t("house_jobs")], [money(spent), t("house_spent")], [money(saved), t("house_saved")], [num(activeG.length), t("house_guar")]].map(([v, l], i) => (
            <View key={i} style={st.stat}><Text style={[st.statV, i === 2 && { color: C.brandBright }]} numberOfLines={1} adjustsFontSizeToFit>{v}</Text><Text style={st.statL}>{l}</Text></View>
          ))}
        </View>
      </Head>
      <View style={{ padding: 16 }}>
        {maint.length > 0 && (
          <>
            <Text style={st.h2}>{t("maint_t")}</Text>
            <Text style={st.muted}>{t("maint_sub")}</Text>
            {maint.slice(0, 4).map((m, i) => {
              const overdue = m.due <= now, tp = techs[m.r.technician_id] || {};
              return (
                <View key={i} style={[st.card, overdue && { borderColor: "#FDE68A", backgroundColor: C.warnSoft }]}>
                  <View style={st.rowC}>
                    <SvcIcon k={m.r.service} size={42} />
                    <View style={{ flex: 1 }}><Text style={st.bold}>{jtName(m.jt)}</Text><Text style={st.muted}>{overdue ? t("maint_due_now") : t("maint_due_on", { d: fmtDate(m.due) })}</Text></View>
                    <View style={[st.pill, overdue && { backgroundColor: "#FDE68A" }]}><Text style={st.pillT}>{overdue ? t("maint_due") : t("maint_in", { c: cnt("days", Math.max(1, Math.ceil((+m.due - +now) / 864e5))) })}</Text></View>
                  </View>
                  <Button kind={overdue ? "brand" : "outline"} title={tp.full_name ? t("maint_book_with", { n: tp.full_name.split(" ")[0] }) : t("maint_book")}
                    onPress={() => router.push({ pathname: "/new/[service]", params: { service: m.r.service, job: String(m.r.job_type_id) } })} />
                </View>
              );
            })}
          </>
        )}

        <Text style={st.h2}>{t("house_history")}</Text>
        {addrs.length > 1 && (
          <View style={[st.wrap, { marginBottom: 6 }]}>
            <Chip label={t("all")} on={!filter} onPress={() => setFilter("")} />
            {addrs.map((a) => <Chip key={a} label={"⌂ " + a} on={filter === a} onPress={() => setFilter(a)} />)}
          </View>
        )}
        {reqs && !done.length && (
          <View style={st.empty}><Icon name="home-outline" size={44} color="#CBD5E1" /><Text style={st.muted}>{t("house_empty")}</Text><View style={{ alignSelf: "stretch" }}><Button kind="brand" title={t("order_tech")} onPress={goHome} /></View></View>
        )}
        {shown.map((r) => {
          const d = new Date(r.done_at || r.created_at), key = monthYear(d);
          const head = key !== lastKey ? key : null; lastKey = key;
          const g = guaranteeEnd(r), gOn = !!g && g > now, tp = techs[r.technician_id] || {};
          return (
            <View key={r.id}>
              {head && <Text style={st.month}>{head}</Text>}
              <View style={st.tl}>
                <View style={st.tlLine} />
                <SvcIcon k={r.service} size={34} />
                <View style={[st.card, { flex: 1, marginTop: 0 }]}>
                  <View style={st.rowB}><Text style={[st.bold, { flex: 1 }]}>{jobName(r)}</Text><Text style={st.price}>{r.quote_only ? t("q_tag") : money(r.final_price)}</Text></View>
                  <Text style={st.muted}>{fmtDate(d)}{qtyText(r) ? " • " + qtyText(r) : ""}{tp.full_name ? " • " + tp.full_name : ""}</Text>
                  {!r.quote_only && <View style={[st.gTag, !gOn && { backgroundColor: C.bg }]}>
                    <Icon name="shield-check" size={13} color={gOn ? C.brandDark : C.muted} />
                    <Text style={[st.gTagT, !gOn && { color: C.muted }]}>{gOn && g ? t("guarantee_until", { d: fmtDate(g) }) : t("guarantee_ended")}</Text>
                  </View>}
                  <View style={[st.wrap, { marginTop: 10 }]}>
                    {!r.quote_only && <Act icon="receipt" label={t("view_receipt")} onPress={() => router.push({ pathname: "/receipt/[id]", params: { id: r.id } })} />}
                    {gOn && <Act icon="shield-check-outline" label={t("claim_guarantee")} onPress={() => router.push({ pathname: "/req/[id]", params: { id: r.id } })} />}
                    <Act icon="refresh" label={t("rebook_short")} brand onPress={() => router.push({ pathname: "/new/[service]", params: { service: r.service, job: String(r.job_type_id), ...(r.technician_id ? { tech: r.technician_id } : {}) } })} />
                  </View>
                </View>
              </View>
            </View>
          );
        })}
        <View style={[st.card, st.rowC]}><Icon name="shield-check-outline" size={20} color={C.muted} /><Text style={[st.muted, { flex: 1 }]}>{t("house_note")}</Text></View>
      </View>
    </ScrollView>
  );
}

function Act({ icon, label, onPress, brand }: { icon: any; label: string; onPress: () => void; brand?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[st.act, brand && { backgroundColor: C.brandSoft }]}>
      <Icon name={icon} size={14} color={brand ? C.brandDark : C.ink} /><Text style={[st.actT, brand && { color: C.brandDark }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: row, flexWrap: "wrap", gap: 8, marginTop: 16 },
  stat: { width: "48%", flexGrow: 1, backgroundColor: "rgba(255,255,255,.07)", borderRadius: 14, padding: 12 },
  statV: { color: "#fff", fontSize: 18, fontWeight: "900", textAlign: "right" },
  statL: { ...rtl, color: "#9FB0C6", fontSize: 12, marginTop: 2 },
  h2: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text, marginTop: 18, marginBottom: 6 },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18, marginTop: 2 },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  price: { fontSize: 15, fontWeight: "900", color: C.ink },
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginTop: 10, borderWidth: 1, borderColor: "#EDF1F5" },
  rowC: { flexDirection: row, alignItems: "center", gap: 10 },
  rowB: { flexDirection: row, alignItems: "center", gap: 8 },
  pill: { backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillT: { fontSize: 11.5, fontWeight: "800", color: C.ink },
  wrap: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  month: { ...rtl, fontSize: 13, fontWeight: "800", color: C.muted, marginTop: 14, marginBottom: 2 },
  tl: { flexDirection: row, alignItems: "flex-start", gap: 10, marginTop: 8 },
  tlLine: { position: "absolute", right: 16, top: 34, bottom: -18, width: 2, backgroundColor: C.line },
  gTag: { flexDirection: row, alignItems: "center", gap: 4, alignSelf: "flex-end", backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, marginTop: 8 },
  gTagT: { fontSize: 11.5, fontWeight: "700", color: C.brandDark },
  act: { flexDirection: row, alignItems: "center", gap: 4, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  actT: { fontSize: 12, fontWeight: "700", color: C.ink },
  empty: { alignItems: "center", gap: 10, paddingVertical: 30 },
});
