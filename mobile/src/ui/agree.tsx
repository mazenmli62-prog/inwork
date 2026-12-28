import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sb } from "../supabase";
import { jobName, jobType, lineSpec, reqLines, store, uLabel, unitOf, noGuarantee } from "../data";
import { matList, partsTotal } from "../job";
import { friendlyError, money, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote } from "./kit";
import { Icon } from "./svc";
import { confirmBox } from "./confirm";

// what the price includes and leaves out, shown wherever an item and its price appear
export function IncExc({ j, compact }: { j: any; compact?: boolean }) {
  const inc: string[] = Array.isArray(j?.includes_ar) ? j.includes_ar : [];
  const exc: string[] = Array.isArray(j?.excludes_ar) ? j.excludes_ar : [];
  if (!inc.length && !exc.length) return null;
  return (
    <View style={[st.ie, compact && { padding: 10 }]}>
      {inc.map((x) => <View key={"i" + x} style={st.ieRow}><Icon name="check-circle" size={16} color={C.brand} /><Text style={st.ieT}>{x}</Text></View>)}
      {exc.map((x) => <View key={"e" + x} style={st.ieRow}><Icon name="close-circle-outline" size={16} color={C.muted} /><Text style={[st.ieT, { color: C.muted }]}>{x}</Text></View>)}
    </View>
  );
}

// the agreed scope, price, parts and guarantee in one place
function Summary({ r }: { r: any }) {
  const j = jobType(r.job_type_id);
  const lines = !!reqLines(r);
  const mats = matList(r);
  const rows: [string, string][] = [[t("agree_item"), jobName(r)]];
  if (Number(r.scope_level) > 1 && r.qty_status === "approved") rows.push([t("scope_level"), t("scope_l" + r.scope_level)]);
  if (!lines && unitOf(j) !== "job") rows.push([t("agree_qty"), `${numD(Number(r.quantity))} ${uLabel(j)}`]);
  if (lines) (reqLines(r) || []).filter((l) => l.q != null).forEach((l, i) => rows.push([`${numD(i + 1)}.`, lineSpec(l)]));
  rows.push([t("agree_price"), money(r.final_price)]);
  if (mats.length) rows.push([t("agree_parts"), `${numD(mats.length)} • ${money(partsTotal(r))}`]);
  if (!noGuarantee(r)) rows.push([t("agree_guarantee"), t("agree_guarantee_v")]);
  return (
    <View style={{ marginTop: 10 }}>
      {rows.map(([k, v]) => (
        <View key={k} style={st.row}><Text style={st.k}>{k}</Text><Text style={st.v}>{v}</Text></View>
      ))}
      {!lines && <IncExc j={j} compact />}
    </View>
  );
}

function Head({ title, sub, icon, tone = C.brandDark }: { title: string; sub?: string; icon: any; tone?: string }) {
  return (
    <View style={st.head}>
      <View style={[st.ic, { backgroundColor: tone === C.warn ? C.warnSoft : C.brandSoft }]}><Icon name={icon} size={20} color={tone} /></View>
      <View style={{ flex: 1 }}><Text style={st.bold}>{title}</Text>{!!sub && <Text style={st.muted}>{sub}</Text>}</View>
    </View>
  );
}

// closed on site: the customer pays only the inspection fee
export function InspectionClosed({ r, role }: { r: any; role: "tech" | "customer" }) {
  if (!r.inspection_only) return null;
  return (
    <View style={st.card}>
      <Head icon="clipboard-check-outline" title={t("insp_" + r.inspection_only)} sub={t((role === "tech" ? "insp_tech" : "insp_cust") + (r.service === "cleaning" ? "_cl" : ""), { f: money(r.final_price) })} />
    </View>
  );
}

export function TechAgreement({ r, onDone }: { r: any; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (r.inspection_only || r.quote_only || !["arrived", "working", "review", "done"].includes(r.status)) return null;
  if (r.agreed_at) return r.status === "arrived" ? <View style={[st.card, st.ok]}><Head icon="handshake-outline" title={t("agree_done_t")} sub={t("agree_done_tech")} /></View> : null;
  const blocked = r.qty_status === "pending" || (r.qty_unsure && r.qty_status !== "approved");
  const send = async () => {
    setErr(null); setBusy(true);
    try { const { error } = await sb.rpc("send_agreement", { p_request: r.id }); if (error) throw error; onDone(); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <View style={[st.card, r.agree_sent_at && st.wait]}>
      <Head icon={r.agree_sent_at ? "clock-outline" : "handshake-outline"} tone={r.agree_sent_at ? C.warn : C.brandDark}
        title={t(r.agree_sent_at ? "agree_wait_t" : "agree_t")} sub={t(r.agree_sent_at ? "agree_wait_sub" : "agree_tech_sub")} />
      <Summary r={r} />
      <ErrorNote text={err} />
      {!r.agree_sent_at && <Button kind="brand" title={t("agree_send")} disabled={blocked} loading={busy} onPress={send} />}
      {blocked && !r.agree_sent_at && <Text style={[st.muted, { textAlign: "center", marginTop: 6 }]}>{t("agree_blocked")}</Text>}
    </View>
  );
}

export function CustomerAgreement({ r, onDone }: { r: any; onDone: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (r.inspection_only || r.quote_only) return null;
  if (r.agreed_at) return r.status === "arrived" || r.status === "working" ? (
    <View style={[st.card, st.ok]}><Head icon="handshake-outline" title={t("agree_done_t")} sub={t("agree_done_cust")} /></View>
  ) : null;
  if (!r.agree_sent_at || r.status !== "arrived") return null;
  const fee = Number(r.inspection_fee ?? store.settings.inspection_fee ?? 150);
  const answer = async (yes: boolean) => {
    if (!yes && !(await confirmBox(t("agree_decline_q"), t("agree_decline_sub", { f: money(Math.min(fee, Number(r.final_price) || fee)) }), t("agree_decline"), "رجوع", true))) return;
    setBusy(yes ? "y" : "n"); setErr(null);
    try { const { error } = await sb.rpc("answer_agreement", { p_request: r.id, p_accept: yes }); if (error) throw error; onDone(); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };
  return (
    <View style={[st.card, st.ask]}>
      <Head icon="handshake-outline" title={t("agree_t")} sub={t("agree_cust_sub")} />
      <Summary r={r} />
      <ErrorNote text={err} />
      <Button kind="brand" title={t("agree_accept")} loading={busy === "y"} onPress={() => answer(true)} />
      <Button kind="link" title={t("agree_decline")} loading={busy === "n"} onPress={() => answer(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5", marginBottom: 12 },
  ok: { borderColor: C.brandSoft, backgroundColor: "#F4FBF7" },
  wait: { backgroundColor: C.warnSoft, borderColor: "#FDE7B0" },
  ask: { borderColor: C.brand, borderWidth: 1.5 },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  ic: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  row: { flexDirection: row, justifyContent: "space-between", gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#F1F4F8" },
  k: { ...rtl, fontSize: 13, color: C.muted },
  v: { fontSize: 13.5, fontWeight: "800", color: C.text, flexShrink: 1, textAlign: "left" },
  ie: { backgroundColor: C.bg, borderRadius: R.md, padding: 12, gap: 6, marginTop: 10 },
  ieRow: { flexDirection: row, alignItems: "flex-start", gap: 8 },
  ieT: { ...rtl, flex: 1, fontSize: 13, lineHeight: 19, color: C.text },
});

// inspection-only requests (plumbing, electrical): a fixed inspection fee; the repair price is agreed outside the app
export function QuoteCard({ role, fee }: { role: "customer" | "tech"; fee: number }) {
  return (
    <View style={qc.card}>
      <View style={qc.top}>
      <View style={qc.ic}><Icon name="clipboard-search-outline" size={24} color={C.brandDark} /></View>
      <View style={{ flex: 1 }}>
        <Text style={qc.t}>{t(role === "tech" ? "q_tech_t" : "q_card_t")}</Text>
        <Text style={qc.s}>{t(role === "tech" ? "q_tech_s" : "q_card_s")}</Text>
      </View>
      </View>
      <View style={qc.fee}><Text style={qc.feeL}>{t("q_fee")}</Text><Text style={qc.feeV}>{money(fee)}</Text></View>
    </View>
  );
}
const qc = StyleSheet.create({
  card: { backgroundColor: C.brandSoft, borderRadius: R.lg, padding: 16, marginTop: 14 },
  top: { flexDirection: row, alignItems: "center", gap: 12 },
  fee: { flexDirection: row, alignItems: "center", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12 },
  feeL: { ...rtl, fontSize: 14, fontWeight: "700", color: C.text },
  feeV: { fontSize: 20, fontWeight: "800", color: C.brandDark },
  ic: { width: 46, height: 46, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  t: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  s: { ...rtl, fontSize: 13.5, color: C.text, lineHeight: 21, marginTop: 3 },
});
