import { useCallback, useEffect, useState } from "react";
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { sb } from "../supabase";
import { jobName, jobType, jtFactors, profilesMap, svcName, uLabel } from "../data";
import { friendlyError, money, nJobs, num, t, timeAgo } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Stars } from "../ui/live";
import { Head } from "../ui/head";
import { Kpi, StatusBadge } from "../ui/tabs";
import { notice } from "../ui/confirm";
import { SITE } from "./Help";

const signed = async (path?: string | null) => {
  if (!path) return null;
  const { data } = await sb.storage.from("private").createSignedUrl(path, 600);
  return data?.signedUrl || null;
};

function Scroll({ title, load, children }: { title: string; load: () => Promise<void>; children: React.ReactNode }) {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <Head title={title} />
      <View style={{ padding: 16, gap: 10 }}>{children}</View>
    </ScrollView>
  );
}

export function AdminTechs() {
  const [list, setList] = useState<any[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc("admin_profiles", { p_role: "technician" });
    if (error) { notice(friendlyError(error)); return; }
    const order: Record<string, number> = { pending: 0, approved: 1, blocked: 2 };
    const rows = (data || []).sort((a: any, b: any) => order[a.status] - order[b.status]);
    // how often each technician raised the scope at the inspection
    const { data: js } = await sb.from("requests").select("technician_id,qty_status,scope_mult").in("technician_id", rows.map((x: any) => x.id)).not("status", "in", "(open,cancelled)").limit(5000);
    const sc: Record<string, { n: number; up: number }> = {};
    (js || []).forEach((q: any) => { const o = (sc[q.technician_id] = sc[q.technician_id] || { n: 0, up: 0 }); o.n++; if (Number(q.scope_mult) > 1 && q.qty_status !== null) o.up++; });
    rows.forEach((x: any) => { x.sc = sc[x.id] || { n: 0, up: 0 }; });
    setList(await Promise.all(rows.map(async (x: any) => ({ ...x, f: await signed(x.id_front_path), b: await signed(x.id_back_path) }))));
  }, []);
  useEffect(() => { load(); }, [load]);
  const set = async (id: string, status: string) => {
    setBusy(id + status);
    try { const { error } = await sb.from("profiles").update({ status }).eq("id", id); if (error) throw error; notice(t("updated")); await load(); }
    catch (e) { notice(friendlyError(e)); } finally { setBusy(null); }
  };
  const tone: Record<string, [string, string]> = { pending: [C.warnSoft, C.warn], approved: [C.brandSoft, C.brandDark], blocked: [C.dangerSoft, C.danger] };
  return (
    <Scroll title={t("techs")} load={load}>
      {list && !list.length && <Text style={st.muted}>{t("no_techs")}</Text>}
      {(list || []).map((x) => (
        <View key={x.id} style={st.card}>
          <View style={st.rowC}>
            <View style={{ flex: 1 }}>
              <Text style={st.bold}>{x.full_name}</Text>
              <Text style={[st.muted, { writingDirection: "ltr" }]}>{x.phone}</Text>
              <Text style={st.small}>{(x.services || []).map(svcName).join(" • ")}{x.area ? " • " + x.area : ""}</Text>
            </View>
            <View style={[st.badge, { backgroundColor: tone[x.status]?.[0] }]}><Text style={[st.badgeT, { color: tone[x.status]?.[1] }]}>{t("t_" + x.status)}</Text></View>
          </View>
          <View style={[st.rowC, { marginTop: 8 }]}>
            <Stars avg={x.rating_avg} count={x.rating_count} /><Text style={st.muted}>• {nJobs(x.jobs_count)}</Text>
            {x.rating_count >= 5 && Number(x.rating_avg) < 3 && <View style={[st.badge, { backgroundColor: C.dangerSoft }]}><Text style={[st.badgeT, { color: C.danger }]}>{t("low_rating")}</Text></View>}
          </View>
          {x.sc?.up > 0 && (
            <View style={[st.rowC, { marginTop: 6 }]}>
              <Text style={st.muted}>{t("scope_ups", { a: num(x.sc.up), b: num(x.sc.n) })}</Text>
              {x.sc.n >= 5 && x.sc.up / x.sc.n > 0.4 && <View style={[st.badge, { backgroundColor: C.warnSoft }]}><Text style={[st.badgeT, { color: C.warn }]}>{t("scope_ups_flag")}</Text></View>}
            </View>
          )}
          {!!x.bio && <Text style={[st.muted, { marginTop: 8 }]}>{x.bio}</Text>}
          {(x.work_photos || []).length > 0 && (
            <>
              <Text style={[st.small, { marginTop: 10 }]}>{t("work_t")}</Text>
              <View style={[st.rowC, { marginTop: 6, flexWrap: "wrap" }]}>
                {x.work_photos.map((u: string) => <Pressable key={u} onPress={() => Linking.openURL(u)}><Image source={{ uri: u }} style={st.id} /></Pressable>)}
              </View>
              <Text style={[st.small, { marginTop: 10 }]}>{t("id_photos")}</Text>
            </>
          )}
          {(x.f || x.b) && (
            <View style={[st.rowC, { marginTop: 10 }]}>
              {[x.f, x.b].filter(Boolean).map((u: string) => <Pressable key={u} onPress={() => Linking.openURL(u)}><Image source={{ uri: u }} style={st.id} /></Pressable>)}
            </View>
          )}
          <View style={[st.rowC, { marginTop: 4 }]}>
            {x.status !== "approved" && <View style={{ flex: 1 }}><Button kind="brand" title={t("activate")} loading={busy === x.id + "approved"} onPress={() => set(x.id, "approved")} /></View>}
            {x.status !== "blocked" && <View style={{ flex: 1 }}><Button kind="outline" title={t("block")} loading={busy === x.id + "blocked"} onPress={() => set(x.id, "blocked")} /></View>}
            <Pressable style={st.call} onPress={() => Linking.openURL(`tel:${x.phone}`)}><Icon name="phone" size={20} color="#fff" /></Pressable>
          </View>
        </View>
      ))}
    </Scroll>
  );
}

export function AdminRequests() {
  const [list, setList] = useState<any[] | null>(null);
  const [ppl, setPpl] = useState<Record<string, any>>({});
  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*").order("created_at", { ascending: false }).limit(50);
    setPpl(await profilesMap((data || []).flatMap((r: any) => [r.customer_id, r.technician_id])));
    setList(data || []);
  }, []);
  useEffect(() => {
    load();
    const ch = sb.channel("admin-req").on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => load()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [load]);
  return (
    <Scroll title={t("all_requests")} load={load}>
      {list && !list.length && <Text style={st.muted}>{t("no_all")}</Text>}
      {(list || []).map((r) => (
        <View key={r.id} style={[st.card, st.rowC]}>
          <SvcIcon k={r.service} size={42} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={st.rowB}><Text style={[st.bold, { flex: 1 }]} numberOfLines={1}>{jobName(r)}</Text><StatusBadge status={r.status} /></View>
            <Text style={st.muted} numberOfLines={1}>{(ppl[r.customer_id] || {}).full_name || ""}{r.technician_id ? " ← " + ((ppl[r.technician_id] || {}).full_name || "") : ""} • {timeAgo(r.created_at)}</Text>
            <Text style={st.small}>{money(r.final_price || r.offered_price)}{r.commission ? ` • ${t("commission_n", { n: money(r.commission) })}` : ""}</Text>
          </View>
        </View>
      ))}
    </Scroll>
  );
}

export function AdminReports() {
  const [list, setList] = useState<any[] | null>(null);
  const [ppl, setPpl] = useState<Record<string, any>>({});
  const load = useCallback(async () => {
    const { data } = await sb.from("reports").select("*").order("created_at", { ascending: false }).limit(50);
    const pm = await profilesMap((data || []).flatMap((r: any) => [r.reporter_id, r.reported_id].filter(Boolean)));
    await Promise.all(Object.keys(pm).map(async (uid) => { const { data: ph } = await sb.rpc("admin_phone", { p_user: uid }); pm[uid].phone = ph || ""; }));
    setPpl(pm); setList(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);
  const close = async (id: string) => {
    const { error } = await sb.from("reports").update({ status: "closed" }).eq("id", id);
    if (error) notice(friendlyError(error)); else load();
  };
  return (
    <Scroll title={t("reports")} load={load}>
      {list && !list.length && <Text style={st.muted}>{t("no_reports")}</Text>}
      {(list || []).map((r) => {
        const who = ppl[r.reporter_id] || {};
        return (
          <View key={r.id} style={st.card}>
            <View style={st.rowB}>
              <Text style={[st.bold, { flex: 1 }]}>{who.full_name || ""}</Text>
              {r.kind === "warranty" && <View style={[st.badge, { backgroundColor: "#F0ECFD" }]}><Text style={[st.badgeT, { color: "#6D4FD1" }]}>{t("k_warranty")}</Text></View>}
              <View style={[st.badge, { backgroundColor: r.status !== "closed" ? C.warnSoft : C.brandSoft }]}><Text style={[st.badgeT, { color: r.status !== "closed" ? C.warn : C.brandDark }]}>{r.kind === "warranty" ? t("w_" + r.status) : t(r.status === "open" ? "r_open" : "r_closed")}</Text></View>
            </View>
            {r.kind === "user" && <Text style={[st.small, { marginTop: 6, color: C.danger, fontWeight: "700" }]}>{t("k_user")} • {t("rep_on", { n: [(ppl[r.reported_id] || {}).full_name, (ppl[r.reported_id] || {}).phone].filter(Boolean).join(" • ") })}</Text>}
            <Text style={[st.body, { marginTop: 6 }]}>{r.body}</Text>
            {Array.isArray(r.photos) && r.photos.length > 0 && <View style={[st.rowC, { marginTop: 8 }]}>{r.photos.map((u: string) => <Pressable key={u} onPress={() => Linking.openURL(u)}><Image source={{ uri: u }} style={st.id} /></Pressable>)}</View>}
            <Text style={[st.muted, { marginTop: 6 }]}>{who.phone ? who.phone + " • " : ""}{timeAgo(r.created_at)}</Text>
            <View style={st.rowC}>
              {!!who.phone && <View style={{ flex: 1 }}><Button kind="outline" title="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/2${who.phone}`)} /></View>}
              {r.status !== "closed" && <View style={{ flex: 1 }}><Button title={t("close_report")} onPress={() => close(r.id)} /></View>}
            </View>
          </View>
        );
      })}
    </Scroll>
  );
}

export function AdminStats() {
  const [k, setK] = useState<[string, string][] | null>(null);
  const [sugg, setSugg] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const decide = async (id: number, ok: boolean) => {
    setBusy(id + (ok ? "y" : "n"));
    const { error } = await sb.rpc("decide_price_suggestion", { p_id: id, p_approve: ok });
    setBusy(null);
    if (error) notice(friendlyError(error)); else load();
  };
  const load = useCallback(async () => {
    sb.from("price_suggestions").select("*").eq("status", "pending").order("created_at", { ascending: false }).then(({ data }) => setSugg(data || []));
    const [{ data: reqs }, { count: techs }, { count: custs }] = await Promise.all([
      sb.from("requests").select("status,final_price,commission,created_at").limit(5000),
      sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "technician").eq("status", "approved").is("deleted_at", null),
      sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer").is("deleted_at", null),
    ]);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const month = new Date(today.getFullYear(), today.getMonth(), 1);
    const sum = (arr: any[], f: string) => arr.reduce((s, r) => s + Number(r[f] || 0), 0);
    const agreed = (reqs || []).filter((r: any) => r.commission != null);
    const tday = agreed.filter((r: any) => new Date(r.created_at) >= today), tmon = agreed.filter((r: any) => new Date(r.created_at) >= month);
    setK([
      ["k_all", num((reqs || []).length)], ["k_agreed", num(agreed.length)],
      ["k_today", money(sum(tday, "commission"))], ["k_month", money(sum(tmon, "commission"))],
      ["k_value", money(sum(tmon, "final_price"))], ["k_total", money(sum(agreed, "commission"))],
      ["k_techs", num(techs || 0)], ["k_custs", num(custs || 0)],
    ]);
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <Scroll title={t("stats")} load={load}>
      <View style={st.kpis}>{(k || []).map(([key, v]) => <Kpi key={key} value={v} label={t(key)} />)}</View>
      <View style={st.card}>
        <Text style={st.bold}>{t("sugg_prices_t")}</Text>
        <Text style={[st.muted, { marginTop: 4 }]}>{t("sugg_prices_sub")}</Text>
        {sugg.length === 0 && <Text style={[st.muted, { marginTop: 10 }]}>{t("sugg_prices_none")}</Text>}
        {sugg.map((x) => {
          const j = jobType(x.job_type_id); if (!j) return null;
          const af = jtFactors(j).find((f) => f.k === "AREA");
          return (
            <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: "#EDF1F5", paddingTop: 10, marginTop: 10 }}>
              <Text style={st.small}>{j.name_ar}{x.area != null && af ? ` — ${af.o[x.area]?.ar || ""}` : ""}</Text>
              <Text style={st.body}>{money(x.old_price)} ← <Text style={{ fontWeight: "800" }}>{money(x.new_price)}</Text>{j.unit !== "job" ? ` / ${uLabel(j)}` : ""}</Text>
              <Text style={st.muted}>{t("sugg_prices_basis", { n: num(x.samples) })}</Text>
              <View style={[st.rowC, { marginTop: 8 }]}>
                <View style={{ flex: 1 }}><Button kind="brand" title={t("approve")} loading={busy === x.id + "y"} onPress={() => decide(x.id, true)} /></View>
                <View style={{ flex: 1 }}><Button kind="outline" title={t("reject")} loading={busy === x.id + "n"} onPress={() => decide(x.id, false)} /></View>
              </View>
            </View>
          );
        })}
      </View>
      <View style={[st.card, st.rowC]}>
        <Icon name="monitor" size={22} color={C.muted} />
        <Text style={[st.muted, { flex: 1 }]}>الأسعار والإعدادات والموردون وأكواد الخصم تُدار من لوحة التحكم على الموقع.</Text>
      </View>
      <Button kind="outline" title="فتح لوحة التحكم على الموقع" onPress={() => Linking.openURL(`${SITE}/#/admin/more`)} />
    </Scroll>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5" },
  rowC: { flexDirection: row, alignItems: "center", gap: 8 },
  rowB: { flexDirection: row, alignItems: "center", justifyContent: "space-between", gap: 8 },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  body: { ...rtl, fontSize: 14, color: C.text, lineHeight: 21 },
  muted: { ...rtl, fontSize: 12.5, color: C.muted },
  small: { ...rtl, fontSize: 13, color: C.text, marginTop: 2 },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  badgeT: { fontSize: 11.5, fontWeight: "800" },
  id: { width: 110, height: 72, borderRadius: 10 },
  call: { width: 52, height: 52, borderRadius: R.md, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", marginTop: 18 },
  kpis: { flexDirection: row, flexWrap: "wrap", gap: 8 },
});
