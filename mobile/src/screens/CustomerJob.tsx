import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { sb } from "../supabase";
import { LIVE, profilesMap, store, noGuarantee } from "../data";
import { friendlyError, minW, money, nJobs, num, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { CHAT_OPEN, LL, Route, checklistOf, dKm, fetchRoute, fmtDist, getContact, guaranteeEnd, matList, partsDue, reportIssue, reviewEnd, reviewSec } from "../job";
import { Button, Field } from "../ui/kit";
import { Icon } from "../ui/svc";
import { Avatar, Stars, TimeBar, useNow } from "../ui/live";
import { confirmBox, notice } from "../ui/confirm";
import { ContactRow, MaterialsCard, ReportSheet, TrackStepper } from "../ui/jobbits";
import { CustomerQtyCard } from "../ui/qty";
import { CustomerAgreement, InspectionClosed, QuoteCard } from "../ui/agree";
import TrackMap, { TrackMapHandle } from "../ui/TrackMap";
import { ClaimStatus, useClaim } from "../ui/warranty";

const fmtDate = (d: Date) => numD(`${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`);
const hrsLeft = (ms: number) => { const h = Math.max(0, Math.floor(ms / 3600000)), m = Math.max(0, Math.floor((ms % 3600000) / 60000)); return numD(`${h}:${String(m).padStart(2, "0")}`); };

// The customer's side from agreement to the guarantee.
export default function CustomerJob({ r, tech, reload }: { r: any; tech: any; reload: () => void }) {
  const router = useRouter();
  const now = useNow(30000);
  const live = LIVE.includes(r.status);
  const home: LL = { lat: r.lat, lng: r.lng };
  const [phone, setPhone] = useState<string | null>(null);
  const [pos, setPos] = useState<LL | null>(tech?.lat != null ? { lat: tech.lat, lng: tech.lng } : null);
  const [route, setRoute] = useState<Route | null>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState<any>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "inspection" | "warranty" | "problem">(null);
  const [claimBump, setClaimBump] = useState(0);
  const { claim, reload: reloadClaim } = useClaim(r.id, claimBump);
  const mapRef = useRef<TrackMapHandle>(null);
  const routeAt = useRef(0);
  const routeFrom = useRef<LL | null>(null);

  useEffect(() => { getContact(r.id, r.status).then(setPhone); }, [r.id, r.status]);
  useEffect(() => { if (r.status === "done") sb.from("ratings").select("*").eq("request_id", r.id).maybeSingle().then(({ data }) => setRating(data || null)); }, [r.status]);

  // live position: a broadcast every 5 s, with the saved position as a fallback
  useEffect(() => {
    if (!live) return;
    const ch = sb.channel("track-" + r.id, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "pos" }, ({ payload }: any) => { if (payload && payload.lat != null) setPos({ lat: payload.lat, lng: payload.lng }); })
      .subscribe();
    const poll = setInterval(async () => {
      const n = (await profilesMap([r.technician_id]))[r.technician_id];
      if (n && n.lat != null) setPos((p) => (!p || dKm(p, { lat: n.lat, lng: n.lng }) > 0.03 ? { lat: n.lat, lng: n.lng } : p));
    }, 20000);
    return () => { sb.removeChannel(ch); clearInterval(poll); };
  }, [live, r.id]);
  useEffect(() => {
    if (!live || !pos) return;
    const moved = routeFrom.current ? dKm(routeFrom.current, pos) : Infinity;
    if (!route || moved > 0.6 || Date.now() - routeAt.current > 90000) {
      routeAt.current = Date.now(); routeFrom.current = pos;
      fetchRoute(pos, home).then((rt) => { setRoute(rt); mapRef.current?.fit(); });
    }
  }, [pos?.lat, pos?.lng, live]);

  const act = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); reload(); } catch (e) { notice(friendlyError(e)); } finally { setBusy(null); }
  };
  const items = checklistOf(r);
  const allChecked = items.every((_, i) => checked[i]);
  const cash = Number(r.final_price) - Number(r.credit_used || 0) + partsDue(r);
  const straight = pos ? dKm(pos, home) : null;
  const arrived = r.status === "arrived" || (straight != null && straight < 0.08);
  const near = !arrived && straight != null && (straight < 0.8 || (route && route.min <= 3));
  const rEnd = reviewEnd(r);
  const gEnd = guaranteeEnd(r);
  const gValid = !!gEnd && gEnd.getTime() > now;

  return (
    <>
      {live && (
        <View style={st.mapWrap}>
          <TrackMap ref={mapRef} home={home} tech={pos} route={route?.coords} height={260} />
          {(arrived || near) && (
            <View style={[st.banner, arrived && { backgroundColor: C.brand }]}>
              <Icon name={arrived ? "map-marker-check" : "clock-fast"} size={18} color="#fff" />
              <Text style={st.bannerT}>{arrived ? t("tech_arrived") : t("tech_near")}</Text>
            </View>
          )}
          <View style={st.eta}>
            {!pos ? <Text style={st.etaMuted}>{t("tracking_wait")}</Text> : arrived ? <Text style={st.etaBig}>{t("tech_arrived")}</Text> : route ? (
              <>
                <Text style={st.etaBig}>{num(route.min)} <Text style={st.etaUnit}>{minW(route.min)}</Text></Text>
                <Text style={st.etaMuted}>{fmtDist(route.km)}{route.ok ? "" : " • " + t("route_approx")}</Text>
                <View style={st.liveTag}><View style={st.liveDot} /><Text style={st.liveT}>{t("live")}</Text></View>
              </>
            ) : <Text style={st.etaMuted}>{t("tracking_wait")}</Text>}
          </View>
          <Pressable style={st.recenter} onPress={() => mapRef.current?.fit()} hitSlop={6}><Icon name="crosshairs-gps" size={20} color={C.ink} /></Pressable>
        </View>
      )}

      <View style={st.card}>
        <View style={st.techRow}>
          <Pressable onPress={() => tech?.id && router.push({ pathname: "/tech/[id]", params: { id: tech.id } })}><Avatar p={tech} size={56} /></Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={st.nameRow}><Text style={st.name} numberOfLines={1}>{tech?.full_name || t("technician")}</Text>{tech?.status === "approved" && <Icon name="check-decagram" size={16} color={C.brand} />}</View>
            <View style={st.metaRow}><Stars avg={tech?.rating_avg} count={tech?.rating_count} /><Text style={st.muted}>• {nJobs(tech?.jobs_count)}</Text></View>
            {!noGuarantee(r) && <View style={st.gChip}><Icon name="shield-check" size={13} color={C.brandDark} /><Text style={st.gChipT}>{t("guarantee")}</Text></View>}
          </View>
          <View style={{ alignItems: "flex-start" }}>
            <Text style={st.muted}>{t(r.status === "done" ? "you_paid" : "you_pay")}</Text>
            <Text style={st.price}>{money(cash)}</Text>
            {partsDue(r) > 0 && <Text style={st.muted}>{t("incl_parts", { n: money(partsDue(r)) })}</Text>}
          </View>
        </View>
        <TrackStepper status={r.status} quote={r.quote_only} service={r.service} />
        {CHAT_OPEN.includes(r.status) && (
          <ContactRow phone={phone} label={t("call_tech")} locked={t("phone_locked")} chatTo={() => router.push({ pathname: "/chat/[id]", params: { id: r.id } })} />
        )}
      </View>

      {r.quote_only && r.status !== "done" && <QuoteCard role="customer" fee={Number(r.final_price)} />}
      <InspectionClosed r={r} role="customer" />
      {!r.inspection_only && !r.quote_only && <CustomerQtyCard r={r} onDone={reload} />}
      <CustomerAgreement r={r} onDone={reload} />

      {(r.status === "working" || r.status === "review") && (
        <View style={[st.card, r.status === "review" && { borderColor: C.brand, borderWidth: 1.5 }]}>
          <View style={st.head}>
            <View style={st.icBox}><Icon name="shield-check-outline" size={20} color={C.ink} /></View>
            <View style={{ flex: 1 }}><Text style={st.h}>{t("inspect_title")}</Text><Text style={st.muted}>{t("inspect_sub")}</Text></View>
          </View>
          {items.map((x, i) => (
            <Pressable key={i} disabled={r.status !== "review"} onPress={() => setChecked((c) => ({ ...c, [i]: !c[i] }))} style={[st.chk, checked[i] && st.chkOn]}>
              <View style={[st.box, checked[i] && st.boxOn]}>{r.status === "review" ? (checked[i] && <Icon name="check" size={15} color="#fff" />) : <Text style={st.boxN}>{numD(i + 1)}</Text>}</View>
              <Text style={st.chkT}>{x}</Text>
            </Pressable>
          ))}
          {r.status === "review" && r.review_hold ? (
            <View style={st.hold}><Icon name="flag-outline" size={18} color={C.warn} /><View style={{ flex: 1 }}><Text style={st.bold}>{t("hold_cust_t")}</Text><Text style={st.muted}>{t("hold_cust_sub")}</Text></View></View>
          ) : r.status === "review" && rEnd ? (
            <View style={{ marginTop: 12 }}>
              <TimeBar deadline={rEnd} total={reviewSec(r) * 1000} />
              <Text style={[st.muted, { marginTop: 6 }]}>{t("auto_approve_in")} {hrsLeft(rEnd - now)}</Text>
            </View>
          ) : null}
          {r.status === "review" && (
            <>
              <Button kind="brand" title={t("confirm_receipt")} disabled={!allChecked} loading={busy === "confirm"} onPress={() => act("confirm", async () => {
                if (!allChecked) throw new Error(t("check_all"));
                if (!(await confirmBox(t("confirm_q"), t("confirm_sub"), t("confirm_receipt")))) return;
                const { error } = await sb.rpc("confirm_job", { p_request: r.id });
                if (error) throw error;
                notice(t("received_ok"));
              })} />
              <Button kind="link" title={t("has_issue")} onPress={() => setSheet("inspection")} />
            </>
          )}
        </View>
      )}

      {r.status === "done" && (
        <>
          {!noGuarantee(r) && <View style={[st.card, st.gCard, !gValid && { opacity: 0.7 }]}>
            <View style={st.head}>
              <View style={[st.icBox, { backgroundColor: C.brandSoft }]}><Icon name="shield-check" size={22} color={C.brandDark} /></View>
              <View style={{ flex: 1 }}><Text style={st.h}>{t("guarantee")}</Text><Text style={st.muted}>{gValid && gEnd ? t("guarantee_until", { d: fmtDate(gEnd) }) : t("guarantee_ended")}</Text></View>
              {gValid && (!claim || claim.status === "closed") && <Pressable onPress={() => setSheet("warranty")} style={st.claim}><Text style={st.claimT}>{t("claim_guarantee")}</Text></Pressable>}
            </View>
            {!!claim && <ClaimStatus claim={claim} role="customer" onChanged={reloadClaim} />}
          </View>}
          {!!r.technician_id && <Button kind="brand" title={t("rebook")} onPress={() => router.push({ pathname: "/new/[service]", params: { service: r.service, tech: r.technician_id } })} />}
          {rating === undefined ? null : rating ? (
            <View style={[st.card, { alignItems: "center" }]}>
              <View style={st.starsRow}>{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name={n <= rating.stars ? "star" : "star-outline"} size={26} color="#F5A524" />)}</View>
              {!!rating.comment && <Text style={[st.muted, { textAlign: "center" }]}>{rating.comment}</Text>}
            </View>
          ) : (
            <View style={[st.card, { alignItems: "center" }]}>
              <Text style={st.h}>{t(r.quote_only ? "q_how_was" : "how_was")}</Text>
              <View style={[st.starsRow, { marginVertical: 12 }]}>
                {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => setStars(n)} hitSlop={6}><Icon name={n <= stars ? "star" : "star-outline"} size={38} color="#F5A524" /></Pressable>)}
              </View>
              <Field value={comment} onChangeText={setComment} placeholder={t("rate_ph")} multiline style={{ height: 80, paddingTop: 12, textAlignVertical: "top", alignSelf: "stretch" }} />
              <View style={{ alignSelf: "stretch" }}>
                <Button title={t("send_rating")} loading={busy === "rate"} onPress={() => act("rate", async () => {
                  if (!stars) throw new Error(t("rate_stars"));
                  const { error } = await sb.rpc("rate_job", { p_request: r.id, p_stars: stars, p_comment: comment });
                  if (error) throw error;
                  notice(t("thanks_rating"));
                  const { data } = await sb.from("ratings").select("*").eq("request_id", r.id).maybeSingle();
                  setRating(data || { stars, comment });
                })} />
              </View>
            </View>
          )}
        </>
      )}

      {!noGuarantee(r) && (r.status !== "done" || matList(r).length > 0) && <MaterialsCard r={r} role="customer" onChanged={reload} />}

      {["assigned", "on_the_way", "arrived"].includes(r.status) && (
        <Button kind="link" title={t("cancel_req")} loading={busy === "cancel"} onPress={() => act("cancel", async () => {
          const onSite = r.status === "arrived";
          const fee = Math.min(Number(r.inspection_fee ?? store.settings.inspection_fee ?? 150), Number(r.final_price) || 150);
          if (!(await confirmBox(t("cancel_q"), onSite ? t(r.service === "cleaning" ? "cancel_onsite_sub_cl" : "cancel_onsite_sub", { f: money(fee) }) : t("cancel_job_sub"), t("cancel_req"), "رجوع", true))) return;
          const { error } = await sb.rpc("cancel_assigned", { p_request: r.id });
          if (error) throw error;
          notice(t("cancelled_ok"));
        })} />
      )}
      <Button kind="link" title={t("problem")} onPress={() => setSheet("problem")} />

      <ReportSheet
        visible={!!sheet}
        title={sheet === "warranty" ? t("claim_q") : t("problem_q")}
        hint={sheet === "warranty" ? t("claim_next") : t("issue_next")}
        onClose={() => setSheet(null)}
        onSend={async (text, photos) => { await reportIssue(r, sheet!, text, photos); notice(sheet === "warranty" ? t("claim_sent") : t("problem_sent")); if (sheet === "warranty") setClaimBump((n) => n + 1); }}
      />
    </>
  );
}

const st = StyleSheet.create({
  mapWrap: { borderRadius: R.xl, overflow: "hidden", marginBottom: 4 },
  banner: { position: "absolute", top: 12, left: 12, right: 12, flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.warn, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 10 },
  bannerT: { ...rtl, color: "#fff", fontWeight: "800", fontSize: 14, flex: 1 },
  eta: { position: "absolute", bottom: 12, right: 12, backgroundColor: "#fff", borderRadius: R.lg, paddingHorizontal: 14, paddingVertical: 10, alignItems: "flex-end", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  etaBig: { fontSize: 22, fontWeight: "900", color: C.ink },
  etaUnit: { fontSize: 14, fontWeight: "700", color: C.muted },
  etaMuted: { fontSize: 12.5, color: C.muted, writingDirection: "rtl" },
  liveTag: { flexDirection: row, alignItems: "center", gap: 4, marginTop: 4 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.danger },
  liveT: { fontSize: 11, fontWeight: "800", color: C.danger },
  recenter: { position: "absolute", bottom: 12, left: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", elevation: 5, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8 },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, marginTop: 12, borderWidth: 1, borderColor: "#EDF1F5" },
  techRow: { flexDirection: row, alignItems: "flex-start", gap: 12 },
  nameRow: { flexDirection: row, alignItems: "center", gap: 4 },
  name: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text, flexShrink: 1 },
  metaRow: { flexDirection: row, alignItems: "center", gap: 5 },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, marginTop: 2, lineHeight: 18 },
  bold: { ...rtl, fontSize: 14, fontWeight: "800", color: C.text },
  price: { fontSize: 22, fontWeight: "900", color: C.ink },
  gChip: { flexDirection: row, alignItems: "center", gap: 4, alignSelf: "flex-end", backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  gChipT: { fontSize: 11.5, fontWeight: "700", color: C.brandDark },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  icBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  h: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  chk: { flexDirection: row, alignItems: "center", gap: 10, padding: 12, borderRadius: R.md, backgroundColor: C.bg, marginTop: 8 },
  chkOn: { backgroundColor: C.brandSoft },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: "#CBD5E1", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: C.brand, borderColor: C.brand },
  boxN: { fontSize: 11, fontWeight: "800", color: C.muted },
  chkT: { ...rtl, flex: 1, fontSize: 14, color: C.text, lineHeight: 20 },
  hold: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.warnSoft, borderRadius: R.md, padding: 12, marginTop: 12 },
  gCard: { borderColor: C.brandSoft, borderWidth: 1.5 },
  claim: { backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  claimT: { fontSize: 12.5, fontWeight: "800", color: C.ink },
  starsRow: { flexDirection: row, gap: 6 },
});
