import { useCallback, useEffect, useRef, useState } from "react";
import { Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import { VideoButton } from "../ui/video";
import { TechClaimCard } from "../ui/warranty";
import { FREE, LIVE, estMinutes, finishBonus, jobName, jobType, jtFactors, lineSpec, optIdx, profilesMap, qtyDesc, reqLines, store, whenText, noGuarantee } from "../data";
import { friendlyError, minW, money, num, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { CHAT_OPEN, LL, nextStep, Route, checklistOf, dKm, fetchRoute, fmtDist, getContact, matList, reviewEnd, reviewSec } from "../job";
import { Button } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Avatar, TimeBar, useNow } from "../ui/live";
import { confirmBox, notice } from "../ui/confirm";
import { ContactRow, Loading, MaterialsCard, TrackStepper } from "../ui/jobbits";
import { TechQtyCard, qtyGate } from "../ui/qty";
import { InspectionClosed, QuoteCard, TechAgreement } from "../ui/agree";
import TrackMap, { TrackMapHandle } from "../ui/TrackMap";
import { lastLoc, startBroadcast, stopBroadcast } from "../techState";

const hrsLeft = (ms: number) => { const h = Math.max(0, Math.floor(ms / 3600000)), m = Math.max(0, Math.floor((ms % 3600000) / 60000)); return numD(`${h}:${String(m).padStart(2, "0")}`); };

// The agreed job, as the technician sees it: get there, do the work, hand it over.
export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const now = useNow(5000);
  const [r, setR] = useState<any>(null);
  const [cust, setCust] = useState<any>({});
  const [phone, setPhone] = useState<string | null>(null);
  const [me, setMe] = useState<LL | null>(lastLoc);
  const [route, setRoute] = useState<Route | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const mapRef = useRef<TrackMapHandle>(null);
  const routeAt = useRef(0);
  const routeFrom = useRef<LL | null>(null);

  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*").eq("id", id).single();
    if (!data) return;
    setR(data);
    if (LIVE.includes(data.status)) startBroadcast(data.id); else stopBroadcast();
    const [pm, ph] = await Promise.all([profilesMap([data.customer_id]), getContact(data.id, data.status)]);
    setCust(pm[data.customer_id] || {}); setPhone(ph);
  }, [id]);
  useEffect(() => {
    load();
    const ch = sb.channel("job-" + id).on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: `id=eq.${id}` }, load).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id, load]);

  // my position from the shared location watcher, and the road route to the customer
  useEffect(() => { if (lastLoc && (!me || dKm(me, lastLoc) > 0.01)) setMe(lastLoc); }, [now]);
  useEffect(() => {
    if (!r || !LIVE.includes(r.status) || !me) return;
    const moved = routeFrom.current ? dKm(routeFrom.current, me) : Infinity;
    if (!route || moved > 0.3 || Date.now() - routeAt.current > 120000) {
      routeAt.current = Date.now(); routeFrom.current = me;
      fetchRoute(me, { lat: r.lat, lng: r.lng }).then((rt) => { setRoute(rt); mapRef.current?.fit(); });
    }
  }, [me?.lat, me?.lng, r?.status]);

  if (!r) return <Loading />;
  const live = LIVE.includes(r.status);
  const next = nextStep(r);
  const fb = finishBonus(r.final_price, Number(r.commission) || 0);
  const partsGate = next === "review" && matList(r).length > 0 && !r.parts_mode;
  const pct = r.commission != null && Number(r.final_price) ? Math.round(Number(r.commission) / Number(r.final_price) * 100) : 0;
  const net = Number(r.final_price) - Number(r.commission || 0);
  const rEnd = reviewEnd(r);
  const items = checklistOf(r);
  const lines = reqLines(r);

  const step = () => run("next", async () => {
    if (next === "review" && !(await confirmBox(t("review_q"), t("review_sub"), t("review_ok")))) return;
    if (next === "done" && !(await confirmBox(t("q_done_q"), t("q_done_s"), t("q_done")))) return;
    const { error } = await sb.rpc("update_job_status", { p_request: r.id, p_status: next });
    if (error) throw error;
    if (next === "review" && fb > 0) notice(t("bonus_added", { n: money(fb) }));
  });
  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); await load(); } catch (e) { notice(friendlyError(e)); } finally { setBusy(null); }
  };
  const navigate = () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}&travelmode=driving`);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[st.top, { paddingTop: insets.top + 10 }]}>
        <View style={st.topRow}>
          <Pressable onPress={() => router.replace("/")} style={st.back} hitSlop={8}><Icon name="arrow-right" size={22} color="#fff" /></Pressable>
          <View style={{ flex: 1 }}>
            <Text style={st.title} numberOfLines={1}>{jobName(r)}</Text>
            <Text style={st.sub} numberOfLines={1}>{whenText(r)}{qtyDesc(r) ? " • " + qtyDesc(r) : ""}</Text>
          </View>
          <SvcIcon k={r.service} size={40} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>

        {r.status !== "done" && r.status !== "cancelled" && (
          <View style={st.mapWrap}>
            <TrackMap ref={mapRef} home={{ lat: r.lat, lng: r.lng }} tech={live ? me : null} route={live ? route?.coords : undefined} height={230} />
            {live && (
              <>
                <View style={st.eta}>
                  {route ? <>
                    <Text style={st.etaBig}>{num(route.min)} <Text style={st.etaUnit}>{minW(route.min)}</Text></Text>
                    <Text style={st.etaMuted}>{fmtDist(route.km)}</Text>
                  </> : <Text style={st.etaMuted}>{t("tracking_wait")}</Text>}
                </View>
                <Pressable style={st.navBtn} onPress={navigate}><Icon name="navigation-variant" size={18} color="#fff" /><Text style={st.navT}>{t("nav_open")}</Text></Pressable>
              </>
            )}
          </View>
        )}

        <View style={st.card}>
          <View style={st.custRow}>
            <Avatar p={cust} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{cust.full_name || t("the_customer")}</Text>
              <View style={st.addrRow}><Icon name="map-marker" size={15} color={C.muted} /><Text style={st.muted}>{r.address}</Text></View>
            </View>
            {!r.quote_only && <View style={{ alignItems: "flex-start" }}>
              <Text style={st.price}>{money(r.final_price || r.offered_price)}</Text>
              {Number(r.credit_used) > 0 && <Text style={st.muted}>{t("pay_cash")}: {money(Number(r.final_price) - Number(r.credit_used))}</Text>}
            </View>}
          </View>

          {r.quote_only ? <View style={{ marginBottom: 12 }}><QuoteCard role="tech" fee={Number(r.final_price)} /></View> : <View style={st.earn}>
            <View style={{ flex: 1 }}><Text style={st.earnL}>{t("your_net")}</Text><Text style={st.earnN}>{money(net)}</Text></View>
            {FREE() || !pct ? <View style={st.free}><Text style={st.freeT}>{t("free_launch_tag")}</Text></View>
              : <Text style={st.earnL}>{t("app_fee", { n: num(pct) })} {money(Number(r.commission))}</Text>}
          </View>}

          {lines ? lines.map((l, i) => { if (l.q != null) return <Text key={i} style={st.spec}>{numD(i + 1)}. {lineSpec(l)}</Text>; const j = jobType(l.j); return <Text key={i} style={st.spec}>{numD(i + 1)}. {j?.name_ar} — {jtFactors(j).map((f) => f.o[optIdx(f, l.a)].ar).join(" • ")}</Text>; })
            : jtFactors(jobType(r.job_type_id)).filter((f) => !(r.in_compound != null && f.k === "AREA")).map((f) => <Text key={f.k} style={st.spec}><Text style={st.muted}>{f.q_ar}: </Text>{f.o[optIdx(f, r.answers)].ar}</Text>)}
          {r.in_compound != null && <Text style={st.spec}><Text style={st.muted}>{t("area_l")}: </Text>{t(r.in_compound ? "area_cmp" : "area_res")}</Text>}
          {!!r.description && <Text style={st.desc}>{r.description}</Text>}
          <VideoButton path={r.video_path} />
          {Array.isArray(r.photos) && r.photos.length > 0 && <View style={st.photos}>{r.photos.map((u: string) => <Pressable key={u} onPress={() => Linking.openURL(u)}><Image source={{ uri: u }} style={st.photo} /></Pressable>)}</View>}

          <TrackStepper status={r.status} quote={r.quote_only} service={r.service} />
          {CHAT_OPEN.includes(r.status) && (
            <ContactRow phone={phone} label={t("call")} locked={t("phone_locked_t")} chatTo={() => router.push({ pathname: "/chat/[id]", params: { id: r.id } })} />
          )}
        </View>

        {r.status === "working" && r.working_at && now > new Date(r.working_at).getTime() + ((estMinutes(r) ? Math.round(estMinutes(r)! * 1.25) : 105) + 15) * 60000 && (
          <View style={st.overdue}>
            <Icon name="timer-alert-outline" size={20} color={C.warn} />
            <View style={{ flex: 1 }}><Text style={st.bold}>{t("overdue_t")}</Text><Text style={st.muted}>{t("overdue_sub")}</Text></View>
          </View>
        )}
        <InspectionClosed r={r} role="tech" />
        {!r.inspection_only && !r.quote_only && <TechQtyCard r={r} onDone={load} />}
        <TechAgreement r={r} onDone={load} />
        {r.inspection_only ? null : next === "working" && (qtyGate(r) || !r.agreed_at) ? (
          <Button kind="dark" disabled title={t(qtyGate(r) ? "qty_gate_btn" : "agree_gate_btn")} onPress={() => {}} />
        ) : next && (partsGate ? (
          <>
            <View style={st.wait}><Icon name="clock-outline" size={18} color={C.warn} /><View style={{ flex: 1 }}><Text style={st.bold}>{t("parts_waiting")}</Text><Text style={st.muted}>{t("finish_after_parts")}</Text></View></View>
            <Button kind="brand" disabled title={fb > 0 ? t("next_review_bonus", { n: money(fb) }) : t("next_review")} onPress={() => {}} />
          </>
        ) : (
          <Button kind={next === "review" || next === "done" ? "brand" : "dark"} loading={busy === "next"} onPress={step}
            title={next === "review" && fb > 0 ? t("next_review_bonus", { n: money(fb) }) : next === "done" ? t("q_done") : t("next_" + next + (next === "arrived" && r.service === "cleaning" ? "_cl" : ""))} />
        ))}

        {r.status === "review" && r.review_hold ? (
          <View style={[st.card, { borderColor: "#FDE68A", backgroundColor: C.warnSoft }]}>
            <View style={st.custRow}><Icon name="flag-outline" size={22} color={C.warn} /><View style={{ flex: 1 }}><Text style={st.bold}>{t("hold_tech_t")}</Text><Text style={st.muted}>{t("hold_tech_sub")}</Text></View></View>
            <Button kind="outline" title={t("hold_read")} onPress={() => router.push({ pathname: "/chat/[id]", params: { id: r.id } })} />
            <Button kind="brand" title={t("note_fixed")} loading={busy === "resolve"} onPress={() => run("resolve", async () => {
              if (!(await confirmBox(t("note_fixed_q"), t("note_fixed_sub"), t("note_fixed")))) return;
              const { error } = await sb.rpc("resolve_note", { p_request: r.id });
              if (error) throw error;
              notice(t("note_fixed_ok"));
            })} />
          </View>
        ) : r.status === "review" && rEnd ? (
          <View style={[st.card, { alignItems: "center" }]}>
            <Icon name="timer-sand" size={30} color={C.brand} />
            <Text style={[st.bold, { marginTop: 8, textAlign: "center" }]}>{t("review_waiting")}</Text>
            <Text style={[st.bigTime]}>{hrsLeft(rEnd - now)}</Text>
            <View style={{ alignSelf: "stretch" }}><TimeBar deadline={rEnd} total={reviewSec(r) * 1000} /></View>
            <Text style={[st.muted, { textAlign: "center", marginTop: 8 }]}>{t("review_wait_sub")}</Text>
            {rEnd <= now && <View style={{ alignSelf: "stretch" }}><Button title={t("next_done")} loading={busy === "close"} onPress={() => run("close", async () => {
              const { error } = await sb.rpc("update_job_status", { p_request: r.id, p_status: "done" });
              if (error) throw error;
            })} /></View>}
          </View>
        ) : null}

        {r.status === "done" && (
          <View style={[st.card, { alignItems: "center" }]}>
            <View style={st.doneIc}><Icon name="check-bold" size={28} color="#fff" /></View>
            <Text style={[st.name, { marginTop: 10 }]}>{t(r.quote_only ? "q_done" : "job_done")}</Text>
            {Number(r.commission) > 0 && <Text style={st.muted}>{t("commission_taken", { n: money(r.commission) })}</Text>}
          </View>
        )}
        {r.status === "done" && <TechClaimCard requestId={r.id} />}

        {items.length > 0 && r.status !== "done" && (
          <View style={st.card}>
            <View style={st.custRow}><Icon name="shield-check-outline" size={22} color={C.ink} /><View style={{ flex: 1 }}><Text style={st.bold}>{t("inspect_title")}</Text><Text style={st.muted}>{t("inspect_preview_sub")}</Text></View></View>
            {items.map((x, i) => <View key={i} style={st.chk}><Text style={st.chkN}>{numD(i + 1)}</Text><Text style={st.chkT}>{x}</Text></View>)}
          </View>
        )}

        {r.status !== "cancelled" && !noGuarantee(r) && (r.status !== "done" || matList(r).length > 0) && <MaterialsCard r={r} role="tech" onChanged={load} />}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  overdue: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 12, marginBottom: 10 },
  top: { backgroundColor: C.ink, paddingHorizontal: 16, paddingBottom: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  topRow: { flexDirection: row, alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  title: { ...rtl, color: "#fff", fontSize: 18, fontWeight: "800" },
  sub: { ...rtl, color: "#9FB0C6", fontSize: 13, marginTop: 2 },
  mapWrap: { borderRadius: R.xl, overflow: "hidden", marginBottom: 4 },
  eta: { position: "absolute", top: 12, right: 12, backgroundColor: "#fff", borderRadius: R.lg, paddingHorizontal: 14, paddingVertical: 8, alignItems: "flex-end", elevation: 5, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 10 },
  etaBig: { fontSize: 20, fontWeight: "900", color: C.ink },
  etaUnit: { fontSize: 13, fontWeight: "700", color: C.muted },
  etaMuted: { fontSize: 12, color: C.muted },
  navBtn: { position: "absolute", bottom: 12, left: 12, right: 12, height: 48, borderRadius: R.md, backgroundColor: C.ink, flexDirection: row, alignItems: "center", justifyContent: "center", gap: 8 },
  navT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, marginTop: 12, borderWidth: 1, borderColor: "#EDF1F5" },
  custRow: { flexDirection: row, alignItems: "flex-start", gap: 12 },
  name: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text },
  addrRow: { flexDirection: row, alignItems: "flex-start", gap: 4, marginTop: 4 },
  muted: { ...rtl, flexShrink: 1, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  bold: { ...rtl, fontSize: 14.5, fontWeight: "800", color: C.text },
  price: { fontSize: 22, fontWeight: "900", color: C.ink },
  earn: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.ink, borderRadius: R.lg, padding: 14, marginTop: 14 },
  earnL: { ...rtl, color: "#9FB0C6", fontSize: 12.5 },
  earnN: { ...rtl, color: "#fff", fontSize: 22, fontWeight: "900" },
  free: { backgroundColor: "rgba(25,201,138,.16)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, maxWidth: 160 },
  freeT: { color: C.brandBright, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
  spec: { ...rtl, fontSize: 14, color: C.text, marginTop: 10 },
  desc: { ...rtl, fontSize: 14, color: C.text, lineHeight: 21, marginTop: 10 },
  photos: { flexDirection: row, gap: 8, marginTop: 10 },
  photo: { width: 80, height: 80, borderRadius: R.sm },
  wait: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 12, marginTop: 14 },
  bigTime: { fontSize: 30, fontWeight: "900", color: C.ink, marginTop: 6 },
  doneIc: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  chk: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  chkN: { width: 24, height: 24, borderRadius: 7, backgroundColor: C.bg, textAlign: "center", lineHeight: 24, fontSize: 12, fontWeight: "800", color: C.muted },
  chkT: { ...rtl, flex: 1, fontSize: 14, color: C.text },
});
