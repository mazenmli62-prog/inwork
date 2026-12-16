import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import {
  OFFER_SEC, RADIUS_KM, SEARCH_SEC, commissionPct, distanceKm, estMinutes, fmtDur, jobName, jobType, offerDeadline, perHour, qtyDesc,
  searchDeadline, store, whenText,
} from "../data";
import { cnt, friendlyError, money, num, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Segmented, Wordmark } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { TimeBar, TimeLeft, useNow } from "../ui/live";
import { confirmBox } from "../ui/confirm";
import { goOffline, goOnline, isOnline, skipped, startSharing } from "../techState";
import { SUPPORT_WA } from "../config";
import TechOnboarding from "./TechOnboarding";

const ACTIVE = ["assigned", "on_the_way", "arrived", "working", "review"];

export default function TechHome() {
  const p = store.profile!;
  const [, bump] = useState(0);
  if (!p.services?.length || !p.id_front_path) return <TechOnboarding onDone={() => bump((n) => n + 1)} />;
  if (p.status !== "approved") return <TechPending />;
  return <TechFeed />;
}

function TechFeed() {
  const p = store.profile!;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [online, setOnline] = useState<boolean | null>(null);
  const [km, setKm] = useState<number>(Number(p.work_km || RADIUS_KM));
  const [leads, setLeads] = useState<any[]>([]);
  const [mine, setMine] = useState<any[]>([]);
  const [active, setActive] = useState<any>(null);
  const [repeat, setRepeat] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const known = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    const since = new Date(Date.now() - SEARCH_SEC * 1000).toISOString();
    const trades: string[] = p.services?.length ? p.services : ["none"];
    const extra = store.jobTypes.filter((j: any) => (j.also_trades || []).some((x: string) => trades.includes(x))).map((j) => j.id);
    let q = sb.from("requests").select("*").eq("status", "open").gte("search_started_at", since);
    q = extra.length ? q.or(`service.in.(${trades.join(",")}),job_type_id.in.(${extra.join(",")})`) : q.in("service", trades);
    const [{ data: reqs }, { data: offers }, { data: act }, { data: me }] = await Promise.all([
      q.order("created_at", { ascending: true }).limit(50),
      sb.from("offers").select("*").eq("technician_id", p.id).eq("status", "pending"),
      sb.from("requests").select("*").eq("technician_id", p.id).in("status", ACTIVE).order("created_at", { ascending: false }).limit(1),
      sb.from("profiles").select("lat,lng,work_km,status").eq("id", p.id).single(),
    ]);
    if (me) Object.assign(p, me);
    setActive(act && act[0] ? act[0] : null);
    setMine((offers || []).filter((o: any) => offerDeadline(o) > Date.now()));
    const list = (reqs || []).map((r: any) => ({ ...r, km: distanceKm(p.lat, p.lng, r.lat, r.lng), mine: r.preferred_tech === p.id }))
      .filter((r: any) => r.mine || !r.preferred_tech || Date.now() - new Date(r.search_started_at || r.created_at).getTime() > 120000)
      .filter((r: any) => (r.mine || r.km == null || r.km <= Math.max(Number(r.search_km || RADIUS_KM), Number(p.work_km || RADIUS_KM))) && searchDeadline(r) > Date.now());
    known.current = new Set(list.map((r: any) => r.id));
    // repeat customers pay a lower commission, so the net figure must know
    const custs = [...new Set(list.map((r: any) => r.customer_id))].filter((c) => !(c in repeat));
    if (custs.length) {
      const add: Record<string, boolean> = {};
      await Promise.all(custs.map(async (c: string) => {
        const { count } = await sb.from("requests").select("id", { count: "exact", head: true }).eq("technician_id", p.id).eq("customer_id", c).eq("status", "done");
        add[c] = (count || 0) > 0;
      }));
      setRepeat((x) => ({ ...x, ...add }));
    }
    setLeads(list);
  }, []);

  useEffect(() => {
    isOnline().then((v) => { setOnline(v); if (v) startSharing(); });
    load();
    const ch = sb.channel("tech-" + p.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "offers", filter: `technician_id=eq.${p.id}` }, (x: any) => {
        if (x.new && x.new.status === "accepted") { router.push({ pathname: "/job/[id]", params: { id: x.new.request_id } }); return; }
        load();
      })
      .subscribe();
    const poll = setInterval(load, 15000);
    return () => { sb.removeChannel(ch); clearInterval(poll); };
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = async (v: boolean) => {
    setErr(null); setBusy("online");
    try { if (v) await goOnline(); else await goOffline(); setOnline(v); await load(); }
    catch (e: any) { setErr(e?.message === "loc_denied" ? t("loc_needed") : friendlyError(e)); }
    finally { setBusy(null); }
  };
  const setWorkKm = async (k: number) => {
    setKm(k);
    const { error } = await sb.from("profiles").update({ work_km: k }).eq("id", p.id);
    if (!error) { p.work_km = k; load(); }
  };
  const withdraw = async (o: any) => {
    setBusy("w-" + o.id);
    try { const { error } = await sb.from("offers").delete().eq("id", o.id); if (error) throw error; await load(); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };
  const logout = async () => { if (await confirmBox(t("logout"), p.full_name || "", t("logout"), "رجوع", true)) { await goOffline().catch(() => {}); sb.auth.signOut(); } };

  const netOf = (r: any) => Math.round(Number(r.offered_price) * (1 - commissionPct(!!repeat[r.customer_id]) / 100));
  const waiting = mine.find((o) => leads.find((r) => r.id === o.request_id));
  const queue = leads.filter((r) => !skipped.has(r.id) && !mine.find((o) => o.request_id === r.id))
    .sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || netOf(b) - netOf(a));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      <View style={[st.top, { paddingTop: insets.top + 14 }]}>
        <View style={st.topRow}>
          <Wordmark light size={22} />
          <Pressable onPress={logout} hitSlop={8} style={st.iconBtn}><Icon name="logout" size={20} color="#fff" /></Pressable>
        </View>
        <Text style={st.hello}>{t("hello_n", { n: (p.full_name || "").split(" ")[0] })}</Text>
        <View style={st.onCard}>
          <View style={{ flex: 1 }}>
            <Text style={st.onTitle}>{online ? t("online") : t("offline")}</Text>
            <Text style={st.onSub}>{online ? t("online_sub", { n: num(km) }) : t("offline_sub")}</Text>
          </View>
          {busy === "online" ? <ActivityIndicator color={C.brandBright} /> :
            <Switch value={!!online} onValueChange={toggle} trackColor={{ true: C.brand, false: "#3A4A63" }} thumbColor="#fff" />}
        </View>
        {online && (
          <View style={{ marginTop: 12 }}>
            <Text style={st.kmQ}>{t("work_km_q")}</Text>
            <Segmented value={String(km)} onChange={(v) => setWorkKm(Number(v))} options={[5, 10, 15].map((k) => ({ value: String(k), label: `${num(k)} ${t("km")}` }))} />
          </View>
        )}
      </View>

      <View style={{ padding: 16 }}>
        <ErrorNote text={err} />
        {active && (
          <Pressable style={st.activeJob} onPress={() => router.push({ pathname: "/job/[id]", params: { id: active.id } })}>
            <SvcIcon k={active.service} size={42} />
            <View style={{ flex: 1 }}><Text style={st.rowTitle}>{jobName(active)}</Text><Text style={st.status}>{t("st_" + active.status)}</Text></View>
            <Icon name="chevron-left" size={22} color="#94A3B8" />
          </Pressable>
        )}

        {online === false && (
          <View style={st.empty}><Icon name="radar" size={40} color={C.muted} /><Text style={st.emptyT}>{t("go_online")}</Text></View>
        )}

        {online && waiting && (() => {
          const r = leads.find((x) => x.id === waiting.request_id);
          return (
            <View style={st.wait}>
              <View style={st.leadHead}>
                <SvcIcon k={r.service} size={40} />
                <View style={{ flex: 1 }}><Text style={st.rowTitle}>{jobName(r)}</Text><Text style={st.rowSub}>{r.km != null ? `${num(r.km.toFixed(1))} ${t("km")} • ` : ""}{whenText(r)}</Text></View>
              </View>
              <Text style={[st.muted, { textAlign: "center", marginTop: 14 }]}>{t("waiting_customer")}</Text>
              <TimeLeft deadline={offerDeadline(waiting)} style={{ fontSize: 28, textAlign: "center", marginTop: 4 }} />
              <TimeBar deadline={offerDeadline(waiting)} total={OFFER_SEC * 1000} />
              <Text style={[st.muted, { textAlign: "center", marginTop: 14 }]}>{t("your_offer")}</Text>
              <Text style={st.bigPrice}>{money(waiting.price)}</Text>
              <Button kind="link" title={t("withdraw")} loading={busy === "w-" + waiting.id} onPress={() => withdraw(waiting)} />
            </View>
          );
        })()}

        {online && !waiting && queue.length === 0 && (
          <View style={st.empty}>
            <View style={st.radar}><View style={st.ring2} /><View style={st.ring1} /><View style={st.core}><Icon name="radar" size={26} color="#fff" /></View></View>
            <Text style={st.emptyT}>{t("waiting_requests")}</Text>
            <Text style={st.emptyS}>{t("waiting_requests_sub")}</Text>
          </View>
        )}

        {online && !waiting && queue.length > 0 && (
          <>
            <View style={st.feedHead}><Text style={st.feedTitle}>{t("feed_n", { c: cnt("reqs", queue.length) })}</Text><Text style={st.muted}>{t("feed_sorted")}</Text></View>
            {queue.map((r) => {
              const mins = estMinutes(r), net = netOf(r), ph = perHour(net, mins);
              return (
                <Pressable key={r.id} onPress={() => router.push({ pathname: "/lead/[id]", params: { id: r.id } })} style={({ pressed }) => [st.lead, r.mine && st.leadMine, pressed && { opacity: 0.9 }]}>
                  <SvcIcon k={r.service} size={42} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={st.rowTitle} numberOfLines={1}>{jobName(r)}</Text>
                    <Text style={st.rowSub} numberOfLines={2}>{r.km != null ? `${num(r.km.toFixed(1))} ${t("km")} • ` : ""}{whenText(r)}{qtyDesc(r) ? " • " + qtyDesc(r) : ""}</Text>
                    <View style={st.tags}>
                      {!!mins && <View style={st.tag}><Icon name="clock-outline" size={12} color={C.muted} /><Text style={st.tagText}>{fmtDur(mins)}</Text></View>}
                      {r.mine ? <View style={[st.tag, st.tagHot]}><Text style={[st.tagText, { color: C.brandDark }]}>{t("rebook_tag")}</Text></View>
                        : repeat[r.customer_id] ? <View style={[st.tag, st.tagHot]}><Text style={[st.tagText, { color: C.brandDark }]}>{t("feed_repeat")}</Text></View> : null}
                    </View>
                  </View>
                  <View style={{ alignItems: "flex-start" }}>
                    <Text style={st.netLbl}>{t("your_net")}</Text>
                    <Text style={st.net}>{money(net)}</Text>
                    {!!ph && <Text style={st.ph}>{t("per_hour", { p: money(ph) })}</Text>}
                    <TimeLeft deadline={searchDeadline(r)} style={{ fontSize: 12, color: C.muted, fontWeight: "600" }} />
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function TechPending() {
  const p = store.profile!;
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState(p.status);
  const needsOnb = !p.services?.length || !p.id_front_path;
  useEffect(() => {
    const id = setInterval(async () => {
      const { data } = await sb.rpc("my_profile");
      const d = Array.isArray(data) ? data[0] : data;
      if (d) { Object.assign(p, d); setStatus(d.status); }
    }, 15000);
    return () => clearInterval(id);
  }, []);
  if (status === "approved" && !needsOnb) return <TechFeed />;
  const blocked = status === "blocked";
  const msg = t(blocked ? "support_msg_blocked" : "support_msg_review", { n: p.full_name || "", p: p.phone || "" });
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingTop: insets.top + 24 }}>
      <Wordmark size={24} />
      <View style={[st.wait, { alignItems: "center", marginTop: 20 }]}>
        <View style={st.radar}><View style={st.ring2} /><View style={st.ring1} /><View style={[st.core, blocked && { backgroundColor: C.danger }]}><Icon name={blocked ? "alert" : needsOnb ? "card-account-details-outline" : "shield-check"} size={26} color="#fff" /></View></View>
        <Text style={[st.emptyT, { marginTop: 14 }]}>{needsOnb ? t("tech_onb") : t(blocked ? "blocked" : "in_review")}</Text>
        <Text style={st.emptyS}>{needsOnb ? t("finish_onb_web") : t(blocked ? "blocked_sub" : "in_review_sub")}</Text>
        {!blocked && !needsOnb && <View style={st.eta}><Icon name="clock-outline" size={16} color={C.brandDark} /><Text style={st.etaText}>{t("review_eta")}</Text></View>}
      </View>
      {needsOnb && <Button kind="brand" title="inwork.vercel.app" onPress={() => Linking.openURL("https://inwork.vercel.app/?pro=1")} />}
      <Button kind="outline" title={t("contact_support_wa")} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(msg)}`)} />
      <Button kind="link" title={t("logout")} onPress={() => sb.auth.signOut()} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 18, paddingBottom: 22, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  topRow: { flexDirection: row, alignItems: "center", justifyContent: "space-between" },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  hello: { ...rtl, color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 18 },
  onCard: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,.07)", borderRadius: R.lg, padding: 14, marginTop: 14 },
  onTitle: { ...rtl, color: "#fff", fontSize: 16, fontWeight: "800" },
  onSub: { ...rtl, color: "#9FB0C6", fontSize: 13, marginTop: 2 },
  kmQ: { ...rtl, color: "#9FB0C6", fontSize: 13, marginBottom: 8 },
  activeJob: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1.5, borderColor: C.brand, marginBottom: 14 },
  status: { ...rtl, fontSize: 13, color: C.brandDark, fontWeight: "700", marginTop: 2 },
  empty: { alignItems: "center", paddingVertical: 30, paddingHorizontal: 16, backgroundColor: "#fff", borderRadius: R.xl },
  emptyT: { fontSize: 17, fontWeight: "800", color: C.text, textAlign: "center", marginTop: 10, writingDirection: "rtl" },
  emptyS: { fontSize: 13.5, color: C.muted, textAlign: "center", marginTop: 6, lineHeight: 21, writingDirection: "rtl" },
  radar: { width: 100, height: 100, alignItems: "center", justifyContent: "center" },
  ring2: { position: "absolute", width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: "rgba(14,163,113,.15)" },
  ring1: { position: "absolute", width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: "rgba(14,163,113,.3)" },
  core: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  feedHead: { flexDirection: row, justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 },
  feedTitle: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted },
  lead: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: "#EDF1F5" },
  leadMine: { borderColor: C.brand, borderWidth: 1.5 },
  rowTitle: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  rowSub: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  tags: { flexDirection: row, gap: 6, marginTop: 2 },
  tag: { flexDirection: row, alignItems: "center", gap: 3, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  tagHot: { backgroundColor: C.brandSoft },
  tagText: { fontSize: 11.5, color: C.muted, fontWeight: "600" },
  netLbl: { fontSize: 11, color: C.muted },
  net: { fontSize: 18, fontWeight: "900", color: C.ink },
  ph: { fontSize: 11, color: C.brandDark, fontWeight: "700" },
  wait: { backgroundColor: "#fff", borderRadius: R.xl, padding: 18, borderWidth: 1.5, borderColor: C.brandSoft },
  leadHead: { flexDirection: row, alignItems: "center", gap: 12 },
  bigPrice: { fontSize: 32, fontWeight: "900", color: C.ink, textAlign: "center" },
  eta: { flexDirection: row, alignItems: "center", gap: 6, backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 14 },
  etaText: { fontSize: 13, color: C.brandDark, fontWeight: "700" },
});
