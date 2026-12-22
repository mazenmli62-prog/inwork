import { useEffect, useState } from "react";
import { IncExc } from "../ui/agree";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import {
  FREE, SEARCH_SEC, commissionPct, distanceKm, estMinutes, fmtDur, jobName, jobType, jtFactors, maxOffer, optIdx, perHour, perks, qtyDesc,
  lineSpec, reqLines, searchDeadline, store, whenText,
} from "../data";
import { cnt, friendlyError, minW, money, num, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Field, Segmented } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { TimeBar, TimeLeft } from "../ui/live";
import LeadMap from "../ui/LeadMap";
import { skipped } from "../techState";

// One customer request, as a technician sees it before making an offer.
export default function LeadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const p = store.profile!;
  const [r, setR] = useState<any>(null);
  const [brief, setBrief] = useState<any>(null);
  const [repeat, setRepeat] = useState(false);
  const [eta, setEta] = useState("30");
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [custom, setCustom] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await sb.from("requests").select("*").eq("id", id).single();
      if (!data) return;
      data.km = distanceKm(p.lat, p.lng, data.lat, data.lng);
      setR(data);
      const [{ data: cb }, { count }] = await Promise.all([
        sb.rpc("customer_brief", { p_request: id }),
        sb.from("requests").select("id", { count: "exact", head: true }).eq("technician_id", p.id).eq("customer_id", data.customer_id).eq("status", "done"),
      ]);
      setBrief((cb && cb[0]) || null);
      setRepeat((count || 0) > 0);
    })();
  }, [id]);

  if (!r) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.brand} /></View>;

  const pct = commissionPct(repeat);
  const price = Number(r.offered_price);
  const fee = Math.round(price * pct / 100), net = price - fee;
  const mins = estMinutes(r), ph = perHour(net, mins);
  const max = maxOffer(r);
  const stepN = price >= 1000 ? 50 : 10;
  const quick = [1, 2, 3].map((n) => price + n * stepN).filter((v) => v <= max);
  // the technician may also type any price between the floor and the cap
  const minOffer = Math.ceil(Number(r.app_price || price) * Number(store.settings.min_offer_pct ?? 90) / 100);
  const customN = Number(custom.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^\d]/g, ""));
  const sendCustom = () => {
    if (!customN || customN < minOffer || customN > max) { setErr(t("custom_range", { a: money(minOffer), b: money(max) })); return; }
    send(customN);
  };
  const lines = reqLines(r);
  const closed = r.status !== "open" || searchDeadline(r) <= Date.now();

  const send = async (offer: number) => {
    setErr(null); setBusy(offer);
    try {
      const { error } = await sb.from("offers").insert({ request_id: r.id, technician_id: p.id, price: offer, eta_minutes: Number(eta) });
      if (error) throw error;
      router.back();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[st.top, { paddingTop: insets.top + 10 }]}>
        <View style={st.topRow}>
          <Pressable onPress={() => router.back()} style={st.back} hitSlop={8}><Icon name="arrow-right" size={22} color="#fff" /></Pressable>
          <View style={{ flex: 1 }}>
            <Text style={st.kicker}>{t("new_request")}</Text>
            <Text style={st.title} numberOfLines={2}>{jobName(r)}</Text>
          </View>
          <SvcIcon k={r.service} size={42} />
        </View>
        <Text style={st.meta}>{r.km != null ? `${num(r.km.toFixed(1))} ${t("km")} • ` : ""}{whenText(r)}{qtyDesc(r) ? " • " + qtyDesc(r) : ""}</Text>
        <View style={st.timerRow}><Icon name="timer-sand" size={15} color="#9FB0C6" /><TimeLeft deadline={searchDeadline(r)} style={{ color: "#fff", fontSize: 14 }} /></View>
        <TimeBar deadline={searchDeadline(r)} total={SEARCH_SEC * 1000} color={C.brandBright} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        {r.mine || r.preferred_tech === p.id ? <View style={st.flag}><Icon name="star" size={15} color={C.brandDark} /><Text style={st.flagText}>{t("rebook_tag")}</Text></View> : null}

        <View style={st.earn}>
          <View style={st.earnTop}>
            <View>
              <Text style={st.earnLbl}>{t("your_net")}</Text>
              <Text style={st.earnNet}>{money(net)}</Text>
            </View>
            <View style={{ alignItems: "flex-start", gap: 4 }}>
              <Text style={st.earnSide}>{t("job_value")} <Text style={st.earnB}>{money(price)}</Text></Text>
              {pct > 0 ? <Text style={st.earnSide}>{t("app_fee", { n: num(pct) })} <Text style={st.earnB}>{money(fee)}</Text></Text>
                : <View style={st.freeTag}><Text style={st.freeText}>{t("free_launch_tag")}</Text></View>}
            </View>
          </View>
          {!!mins && <Text style={st.earnTime}>{t("est_time", { d: fmtDur(mins) })}  {ph ? <Text style={{ fontWeight: "800", color: C.brandBright }}>{t("per_hour", { p: money(ph) })}</Text> : null}</Text>}
          <View style={st.perks}>
            {perks(r, price, pct).map((x, i) => (
              <View key={i} style={st.perk}><Icon name="check" size={13} color={C.brandBright} /><Text style={st.perkText}>{x}</Text></View>
            ))}
          </View>
        </View>

        {brief && (
          <View style={[st.card, brief.late_cancels >= 2 && { borderColor: "#FDE68A", backgroundColor: C.warnSoft }]}>
            <View style={st.briefRow}>
              <Icon name="account-outline" size={20} color={C.muted} />
              <View style={{ flex: 1 }}>
                <Text style={st.bold}>{brief.done_count ? t("cust_done", { c: cnt("done", brief.done_count) }) : t("cust_new")}</Text>
                <Text style={st.muted}>{brief.late_cancels ? t("cust_cancels", { c: cnt("cancels", brief.late_cancels) }) : t("cust_no_cancels")}</Text>
              </View>
            </View>
          </View>
        )}

        <View style={st.card}>
          {lines ? lines.map((l, i) => {
            const j = jobType(l.j);
            if (l.q != null) { const [nm, ...rest] = lineSpec(l).split(" • "); return <View key={i} style={st.dev}><Text style={st.devN}>{numD(i + 1)}</Text><View style={{ flex: 1 }}><Text style={st.bold}>{nm}</Text>{rest.length > 0 && <Text style={st.muted}>{rest.join(" • ")}</Text>}</View></View>; }
            return <View key={i} style={st.dev}><Text style={st.devN}>{numD(i + 1)}</Text><View style={{ flex: 1 }}><Text style={st.bold}>{j?.name_ar}</Text><Text style={st.muted}>{jtFactors(j).map((f) => f.o[optIdx(f, l.a)].ar).join(" • ")}</Text></View></View>;
          }) : jtFactors(jobType(r.job_type_id)).filter((f) => !(r.in_compound != null && f.k === "AREA")).map((f) => (
            <Text key={f.k} style={st.spec}><Text style={st.muted}>{f.q_ar}: </Text>{f.o[optIdx(f, r.answers)].ar}</Text>
          ))}
          {r.in_compound != null && <Text style={st.spec}><Text style={st.muted}>{t("area_l")}: </Text>{t(r.in_compound ? "area_cmp" : "area_res")}</Text>}
          {!!r.description && <Text style={st.desc}>{r.description}</Text>}
          {!reqLines(r) && <IncExc j={jobType(r.job_type_id)} compact />}
          {Array.isArray(r.photos) && r.photos.length > 0 && (
            <View style={st.photos}>{r.photos.map((u: string) => <Image key={u} source={{ uri: u }} style={st.photo} />)}</View>
          )}
          <View style={{ marginTop: 12 }}><LeadMap at={{ lat: r.lat, lng: r.lng }} me={p.lat != null ? { lat: p.lat, lng: p.lng } : null} /></View>
        </View>

        {closed ? (
          <View style={[st.card, { alignItems: "center" }]}><Text style={st.bold}>{t("search_ended")}</Text></View>
        ) : (
          <View style={st.card}>
            {r.when_text === "now" ? (
              <>
                <Text style={st.label}>{t("eta")}</Text>
                <Segmented value={eta} onChange={setEta} options={["15", "30", "45", "60"].map((m) => ({ value: m, label: `${num(Number(m))} ${minW(Number(m))}` }))} />
              </>
            ) : (
              <View style={st.whenNote}><Icon name="calendar" size={16} color={C.ink} /><Text style={st.whenText}>{t("when_note", { w: whenText(r) })}</Text></View>
            )}
            <Button kind="brand" title={t("accept_for", { n: money(price) })} loading={busy === price} onPress={() => send(price)} />
            {quick.length > 0 && (
              <>
                <Text style={[st.muted, { textAlign: "center", marginTop: 14 }]}>{t("or_offer")}</Text>
                <View style={st.quick}>
                  {quick.map((v) => (
                    <Pressable key={v} onPress={() => send(v)} style={({ pressed }) => [st.q, pressed && { opacity: 0.8 }]} disabled={busy != null}>
                      {busy === v ? <ActivityIndicator color={C.ink} /> : <>
                        <Text style={st.qPrice}>{money(v)}</Text>
                        <Text style={st.qNet}>{t("net_short", { n: money(Math.round(v * (1 - pct / 100))) })}</Text>
                      </>}
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <Text style={[st.muted, { textAlign: "center", marginTop: 14 }]}>{t("custom_or")}</Text>
            <View style={st.customRow}>
              <Field value={custom} onChangeText={setCustom} keyboardType="number-pad" placeholder={t("custom_ph")} style={{ flex: 1, minWidth: 0, width: 0, textAlign: "center", fontSize: 18, fontWeight: "800" }} maxLength={7} />
              <View style={{ width: 120 }}><Button kind="dark" title={t("custom_send")} loading={busy === customN && customN > 0} onPress={sendCustom} /></View>
            </View>
            {customN > 0 && <Text style={[st.muted, { textAlign: "center", marginTop: 4 }]}>{t("net_short", { n: money(Math.round(customN * (1 - pct / 100))) })}</Text>}
            <Text style={[st.muted, { textAlign: "center", marginTop: 10 }]}>{FREE() ? "" : t("commission_note", { n: money(fee) }) + " • "}{t("custom_range", { a: money(minOffer), b: money(max) })}</Text>
            <ErrorNote text={err} />
            <Button kind="outline" title={t("skip")} onPress={() => { skipped.add(r.id); router.back(); }} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  customRow: { flexDirection: row, alignItems: "center", gap: 8, marginTop: 8 },
  top: { backgroundColor: C.ink, paddingHorizontal: 16, paddingBottom: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  topRow: { flexDirection: row, alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  kicker: { ...rtl, color: C.brandBright, fontSize: 12.5, fontWeight: "700" },
  title: { ...rtl, color: "#fff", fontSize: 19, fontWeight: "800", marginTop: 2 },
  meta: { ...rtl, color: "#9FB0C6", fontSize: 13, marginTop: 12, lineHeight: 19 },
  timerRow: { flexDirection: row, alignItems: "center", gap: 6, marginTop: 8 },
  flag: { flexDirection: row, alignItems: "center", gap: 6, alignSelf: "flex-end", backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 12 },
  flagText: { color: C.brandDark, fontWeight: "800", fontSize: 13 },
  earn: { backgroundColor: C.ink, borderRadius: R.xl, padding: 18 },
  earnTop: { flexDirection: row, justifyContent: "space-between", alignItems: "flex-start" },
  earnLbl: { ...rtl, color: "#9FB0C6", fontSize: 13 },
  earnNet: { color: "#fff", fontSize: 32, fontWeight: "900", textAlign: "right" },
  earnSide: { color: "#9FB0C6", fontSize: 12.5 },
  earnB: { color: "#fff", fontWeight: "800" },
  freeTag: { backgroundColor: "rgba(25,201,138,.16)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, maxWidth: 150 },
  freeText: { color: C.brandBright, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
  earnTime: { ...rtl, color: "#C7D2E0", fontSize: 13, marginTop: 12 },
  perks: { marginTop: 12, gap: 6 },
  perk: { flexDirection: row, alignItems: "flex-start", gap: 6 },
  perkText: { ...rtl, flex: 1, color: "#C7D2E0", fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, marginTop: 12, borderWidth: 1, borderColor: "#EDF1F5" },
  briefRow: { flexDirection: row, alignItems: "center", gap: 10 },
  bold: { ...rtl, fontSize: 14.5, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, marginTop: 2 },
  dev: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  devN: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.brandSoft, color: C.brandDark, textAlign: "center", lineHeight: 26, fontWeight: "800" },
  spec: { ...rtl, fontSize: 14, color: C.text, marginBottom: 4 },
  desc: { ...rtl, fontSize: 14, color: C.text, lineHeight: 21, marginTop: 10 },
  photos: { flexDirection: row, gap: 8, marginTop: 10 },
  photo: { width: 84, height: 84, borderRadius: R.sm },
  label: { ...rtl, fontSize: 14.5, fontWeight: "800", color: C.text, marginBottom: 10 },
  whenNote: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.bg, borderRadius: R.md, padding: 12 },
  whenText: { ...rtl, flex: 1, fontSize: 14, color: C.ink, fontWeight: "700" },
  quick: { flexDirection: row, gap: 8, marginTop: 10 },
  q: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: R.md, paddingVertical: 12, alignItems: "center", backgroundColor: "#fff", minHeight: 62, justifyContent: "center" },
  qPrice: { fontSize: 16, fontWeight: "900", color: C.ink },
  qNet: { fontSize: 11.5, color: C.muted, marginTop: 2 },
});
