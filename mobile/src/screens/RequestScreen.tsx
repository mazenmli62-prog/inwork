import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import {
  OFFER_SEC, RADIUS_KM, SEARCH_SEC, jobName, jobType, jtFactors, offerDeadline, optIdx, profilesMap, reqLines, searchDeadline, whenText,
} from "../data";
import { cnt, friendlyError, minW, money, nJobs, num, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Avatar, Stars, TimeBar, TimeLeft, useNow } from "../ui/live";
import { confirmBox } from "../ui/confirm";

export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [r, setR] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [techs, setTechs] = useState<Record<string, any>>({});
  const [near, setNear] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const widened = useRef(0);

  const load = useCallback(async () => {
    const { data: req } = await sb.from("requests").select("*").eq("id", id).single();
    if (!req) return;
    setR(req);
    if (req.status === "open") {
      const { data: of } = await sb.from("offers").select("*").eq("request_id", id).eq("status", "pending").order("price");
      const list = of || [];
      setOffers(list);
      const ids = [...list.map((o: any) => o.technician_id)];
      if (ids.length) setTechs(await profilesMap(ids));
      // widen the search automatically when nobody answers
      const elapsed = Date.now() - new Date(req.search_started_at || req.created_at).getTime();
      const km = Number(req.search_km || RADIUS_KM);
      const live = list.filter((o: any) => offerDeadline(o) > Date.now());
      if (!live.length && searchDeadline(req) > Date.now() && Date.now() - widened.current > 60000 && ((elapsed > 180000 && km < 10) || (elapsed > 360000 && km < 15))) {
        widened.current = Date.now();
        await sb.rpc("widen_search", { p_request: id }).then(() => {}, () => {});
      }
      sb.rpc("nearby_techs", { p_request: id }).then(({ data }) => setNear(Array.isArray(data) ? data.length : null), () => {});
    } else if (req.technician_id) {
      setTechs(await profilesMap([req.technician_id]));
    }
  }, [id]);

  useEffect(() => {
    load();
    const ch = sb.channel("req-" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "offers", filter: `request_id=eq.${id}` }, () => load())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: `id=eq.${id}` }, () => load())
      .subscribe();
    const poll = setInterval(load, 15000);
    return () => { sb.removeChannel(ch); clearInterval(poll); };
  }, [id, load]);

  const act = async (key: string, fn: () => Promise<void>) => {
    setErr(null); setBusy(key);
    try { await fn(); await load(); } catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };

  if (!r) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.brand} /></View>;

  const lines = reqLines(r);
  const specs = lines
    ? lines.map((l, i) => { const j = jobType(l.j); return `${numD(i + 1)}. ${j?.name_ar || ""} — ${jtFactors(j).map((f) => f.o[optIdx(f, l.a)].ar).join(" • ")}`; })
    : jtFactors(jobType(r.job_type_id)).map((f) => `${f.q_ar}: ${f.o[optIdx(f, r.answers)].ar}`);
  const deadline = searchDeadline(r);
  const timeUp = deadline <= now;
  const live = offers.filter((o) => offerDeadline(o) > now);
  const km = Number(r.search_km || RADIUS_KM);
  const tech = r.technician_id ? techs[r.technician_id] : null;

  const accept = (o: any) => act("acc-" + o.id, async () => {
    const tp = techs[o.technician_id] || {};
    if (!(await confirmBox(t("accept_q", { n: tp.full_name || t("technician") }), t("accept_sub", { p: money(o.price) }), t("accept_ok")))) return;
    const { error } = await sb.rpc("accept_offer", { p_offer: o.id });
    if (error) throw error;
  });
  const decline = (o: any) => act("dec-" + o.id, async () => {
    const { error } = await sb.rpc("decline_offer", { p_offer: o.id });
    if (error) throw error;
  });
  const searchAgain = () => act("again", async () => {
    const { error } = await sb.from("requests").update({ offered_price: Number(r.offered_price), search_started_at: new Date().toISOString() }).eq("id", r.id);
    if (error) throw error;
  });
  const notifyFree = () => act("notify", async () => {
    const { error } = await sb.rpc("notify_when_free", { p_request: r.id });
    if (error) throw error;
  });
  const cancel = () => act("cancel", async () => {
    if (!(await confirmBox(t("cancel_q"), t("cancel_sub"), t("cancel_req"), "رجوع", true))) return;
    const { error } = await sb.from("requests").update({ status: "cancelled" }).eq("id", r.id);
    if (error) throw error;
  });

  const header = (
    <View style={[st.top, { paddingTop: insets.top + 10 }]}>
      <View style={st.topRow}>
        <Pressable onPress={() => router.replace("/")} style={st.back} hitSlop={8} accessibilityLabel={t("back_home")}>
          <Icon name="arrow-right" size={22} color="#fff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={st.topTitle} numberOfLines={1}>{jobName(r)}</Text>
          <Text style={st.topSub}>{whenText(r)}</Text>
        </View>
        <SvcIcon k={r.service} size={40} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      >
        {r.status === "open" && live.length > 0 && (
          <>
            <View style={st.offersHead}>
              <Text style={st.h2}>{t("offers_n", { c: cnt("offers", live.length) })}</Text>
              <Text style={st.muted}>{t("your_fare")} <Text style={st.bold}>{money(r.offered_price)}</Text></Text>
            </View>
            {live.map((o, i) => {
              const tp = techs[o.technician_id] || {};
              const below = Number(r.offered_price) - Number(o.price), above = Number(o.price) - Number(r.offered_price);
              return (
                <View key={o.id} style={[st.offer, i === 0 && live.length > 1 && st.best]}>
                  {i === 0 && live.length > 1 && <View style={st.bestTag}><Text style={st.bestText}>{t("best")}</Text></View>}
                  <View style={st.offerRow}>
                    <Avatar p={tp} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={st.nameRow}>
                        <Text style={st.name} numberOfLines={1}>{tp.full_name || t("technician")}</Text>
                        {tp.status === "approved" && <Icon name="check-decagram" size={16} color={C.brand} />}
                      </View>
                      <View style={st.metaRow}><Stars avg={tp.rating_avg} count={tp.rating_count} /><Text style={st.muted}>• {nJobs(tp.jobs_count)}</Text></View>
                      {!!tp.years_exp && <Text style={st.muted}>{t("years_exp", { c: cnt("years", tp.years_exp) })}</Text>}
                      <View style={st.metaRow}>
                        <Icon name={r.when_text === "now" ? "clock-outline" : "calendar"} size={14} color={C.muted} />
                        <Text style={st.muted}>{r.when_text === "now" ? t("arrives_in", { n: num(o.eta_minutes), u: minW(o.eta_minutes) }) : t("comes_at", { w: whenText(r) })}</Text>
                      </View>
                    </View>
                    <View style={{ alignItems: "flex-start" }}>
                      <Text style={st.offerPrice}>{money(o.price)}</Text>
                      <Text style={[st.diff, above > 0 && { color: C.warn }]}>
                        {below > 0 ? t("below_yours", { n: money(below) }) : above > 0 ? t("above_yours", { n: money(above) }) : t("same_yours")}
                      </Text>
                      <View style={st.validRow}><Text style={st.validText}>{t("offer_valid")}</Text><TimeLeft deadline={offerDeadline(o)} style={{ fontSize: 12.5 }} /></View>
                    </View>
                  </View>
                  <TimeBar deadline={offerDeadline(o)} total={OFFER_SEC * 1000} />
                  <View style={st.actions}>
                    <View style={{ flex: 2 }}><Button kind="brand" title={t("accept")} loading={busy === "acc-" + o.id} onPress={() => accept(o)} /></View>
                    <View style={{ flex: 1 }}><Button kind="outline" title={t("decline")} loading={busy === "dec-" + o.id} onPress={() => decline(o)} /></View>
                  </View>
                </View>
              );
            })}
            {!timeUp && <View style={st.still}><View style={st.dot} /><Text style={[st.muted, { flex: 1 }]}>{t("still_searching")}</Text></View>}
          </>
        )}

        {r.status === "open" && !live.length && !timeUp && (
          <View style={[st.card, { alignItems: "center" }]}>
            <View style={st.radar}><View style={st.ring2} /><View style={st.ring1} /><View style={st.core}><Icon name="radar" size={28} color="#fff" /></View></View>
            <Text style={st.h2c}>{t("searching")}</Text>
            <Text style={st.mutedC}>{t("searching_sub")}</Text>
            <View style={st.timer}><Text style={st.muted}>{t("time_left")}</Text><TimeLeft deadline={deadline} style={{ fontSize: 22 }} /></View>
            <View style={{ alignSelf: "stretch" }}><TimeBar deadline={deadline} total={SEARCH_SEC * 1000} /></View>
            <View style={st.nearBox}>
              <Icon name="account-hard-hat" size={18} color={C.brandDark} />
              <Text style={st.nearText}>
                {near == null ? t("near_looking") : near === 1 ? t("near_one") : near > 1 ? t("near_n", { c: cnt("techs", near) }) : km >= 15 ? t("near_none_max") : t("near_none")}
              </Text>
            </View>
            <Text style={st.mutedC}>{t(km > RADIUS_KM ? "near_widened" : "near_radius", { n: num(km) })}</Text>
            <View style={st.priceLine}><Text style={st.muted}>{t("service_price")}</Text><Text style={st.priceBrand}>{money(r.offered_price)}</Text></View>
            <Text style={[st.mutedC, { fontSize: 12 }]}>{t("search_rule")}</Text>
          </View>
        )}

        {r.status === "open" && !live.length && timeUp && (
          <View style={[st.card, { alignItems: "center" }]}>
            <View style={st.timesUp}><Icon name="clock-outline" size={30} color={C.warn} /></View>
            <Text style={st.h2c}>{t("times_up")}</Text>
            <Text style={st.mutedC}>{t("times_up_sub")}</Text>
            <View style={{ alignSelf: "stretch" }}>
              <Button kind="brand" title={t("search_again_same")} loading={busy === "again"} onPress={searchAgain} />
              {r.notify_when_free
                ? <View style={st.okNote}><Icon name="bell-check-outline" size={18} color={C.brandDark} /><Text style={st.okText}>{t("notify_on")}</Text></View>
                : <Button kind="outline" title={t("notify_free")} loading={busy === "notify"} onPress={notifyFree} />}
            </View>
          </View>
        )}

        {r.status === "open" && <Button kind="link" title={t("cancel_req")} loading={busy === "cancel"} onPress={cancel} />}

        {!["open", "cancelled"].includes(r.status) && (
          <View style={st.card}>
            <View style={st.assignedHead}><Icon name="check-circle" size={22} color={C.brand} /><Text style={st.h2}>{r.status === "assigned" ? t("assigned_title") : t("st_" + r.status)}</Text></View>
            {tech && (
              <View style={[st.offerRow, { marginTop: 14 }]}>
                <Avatar p={tech} size={56} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={st.name}>{tech.full_name}</Text>
                  <View style={st.metaRow}><Stars avg={tech.rating_avg} count={tech.rating_count} /><Text style={st.muted}>• {nJobs(tech.jobs_count)}</Text></View>
                </View>
                <View style={{ alignItems: "flex-start" }}>
                  <Text style={st.muted}>{t("you_pay")}</Text>
                  <Text style={st.offerPrice}>{money(r.final_price || r.offered_price)}</Text>
                </View>
              </View>
            )}
            {r.status !== "done" && <View style={st.soon}><Icon name="clock-outline" size={18} color={C.warn} /><Text style={st.soonText}>{t("assigned_sub")}</Text></View>}
          </View>
        )}

        {r.status === "cancelled" && (
          <View style={[st.card, { alignItems: "center" }]}>
            <Icon name="close-circle-outline" size={40} color={C.muted} />
            <Text style={st.h2c}>{t("cancelled_msg")}</Text>
            <View style={{ alignSelf: "stretch" }}><Button kind="brand" title={t("order_again")} onPress={() => router.replace({ pathname: "/new/[service]", params: { service: r.service } })} /></View>
          </View>
        )}

        <ErrorNote text={err} />

        <View style={[st.card, { marginTop: 14 }]}>
          {specs.length > 0 && <View style={st.specs}>{specs.map((s, i) => <Text key={i} style={st.spec}>{s}</Text>)}</View>}
          {!!r.description && <Text style={st.desc}>{r.description}</Text>}
          <View style={st.addr}><Icon name="map-marker" size={18} color={C.muted} /><Text style={st.addrText}>{r.address}</Text></View>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 16, paddingBottom: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  topRow: { flexDirection: row, alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  topTitle: { ...rtl, color: "#fff", fontSize: 18, fontWeight: "800" },
  topSub: { ...rtl, color: "#9FB0C6", fontSize: 13, marginTop: 2 },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 18, borderWidth: 1, borderColor: "#EDF1F5" },
  h2: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text },
  h2c: { fontSize: 19, fontWeight: "800", color: C.text, textAlign: "center", marginTop: 12, writingDirection: "rtl" },
  muted: { ...rtl, fontSize: 13, color: C.muted },
  mutedC: { fontSize: 13.5, color: C.muted, textAlign: "center", marginTop: 6, lineHeight: 21, writingDirection: "rtl" },
  bold: { fontWeight: "800", color: C.text },
  offersHead: { flexDirection: row, justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  offer: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, marginBottom: 12, borderWidth: 1.5, borderColor: "#EDF1F5" },
  best: { borderColor: C.brand },
  bestTag: { position: "absolute", top: -11, right: 16, backgroundColor: C.brand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  bestText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  offerRow: { flexDirection: row, alignItems: "flex-start", gap: 12 },
  nameRow: { flexDirection: row, alignItems: "center", gap: 4 },
  name: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text, flexShrink: 1 },
  metaRow: { flexDirection: row, alignItems: "center", gap: 5 },
  offerPrice: { fontSize: 21, fontWeight: "900", color: C.ink },
  diff: { fontSize: 12, color: C.brandDark, fontWeight: "700", marginTop: 2 },
  validRow: { flexDirection: row, alignItems: "center", gap: 4, marginTop: 6, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  validText: { fontSize: 11.5, color: C.muted },
  actions: { flexDirection: row, gap: 10 },
  still: { flexDirection: row, alignItems: "center", gap: 8, paddingHorizontal: 4, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.brand },
  radar: { width: 110, height: 110, alignItems: "center", justifyContent: "center" },
  ring2: { position: "absolute", width: 110, height: 110, borderRadius: 55, borderWidth: 2, borderColor: "rgba(14,163,113,.15)" },
  ring1: { position: "absolute", width: 82, height: 82, borderRadius: 41, borderWidth: 2, borderColor: "rgba(14,163,113,.3)" },
  core: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  timer: { flexDirection: row, alignItems: "center", gap: 8, marginTop: 14 },
  nearBox: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 16, alignSelf: "stretch" },
  nearText: { ...rtl, flex: 1, fontSize: 14, color: C.brandDark, fontWeight: "700" },
  priceLine: { flexDirection: row, justifyContent: "space-between", alignItems: "center", alignSelf: "stretch", marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line },
  priceBrand: { fontSize: 20, fontWeight: "900", color: C.brandDark },
  timesUp: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.warnSoft, alignItems: "center", justifyContent: "center" },
  okNote: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 12 },
  okText: { ...rtl, flex: 1, color: C.brandDark, fontWeight: "700", fontSize: 13.5 },
  assignedHead: { flexDirection: row, alignItems: "center", gap: 8 },
  soon: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 12, marginTop: 14 },
  soonText: { ...rtl, flex: 1, fontSize: 13, color: C.warn, lineHeight: 20 },
  specs: { backgroundColor: C.bg, borderRadius: R.sm, padding: 12, gap: 4, marginBottom: 10 },
  spec: { ...rtl, fontSize: 13.5, color: C.text },
  desc: { ...rtl, fontSize: 14, color: C.text, lineHeight: 21, marginBottom: 10 },
  addr: { flexDirection: row, alignItems: "flex-start", gap: 6 },
  addrText: { ...rtl, flex: 1, fontSize: 14, color: C.text, lineHeight: 20 },
});
