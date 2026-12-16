import { useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { sb } from "../supabase";
import { JobType, fairMarket, jobType, reqLines, store, uLabel, unitOf } from "../data";
import { friendlyError, money, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, Chip, ErrorNote, Field, Segmented } from "./kit";
import { Icon } from "./svc";
import { confirmBox } from "./confirm";
import { pickPhotos, uploadPhoto } from "./jobbits";

// The real scope, set by the technician at the inspection (level of work, item, quantity) and approved by the customer.
const OPEN = ["assigned", "on_the_way", "arrived"];
export const qtyGate = (r: any) => (!!r.qty_unsure && r.qty_status !== "approved") || r.qty_status === "pending";
const levelMult = (l: number) => (l === 3 ? Number(store.settings.scope_mult_3 ?? 2.5) : l === 2 ? Number(store.settings.scope_mult_2 ?? 1.5) : 1);
const unitOfReq = (r: any, jid?: number) => uLabel(jobType(jid ?? r.job_type_id));
const toEn = (s: string) => s.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));

function Header({ title, sub, icon = "ruler-square" }: { title: string; sub?: string; icon?: any }) {
  return (
    <View style={st.head}>
      <View style={st.ic}><Icon name={icon} size={20} color={C.brandDark} /></View>
      <View style={{ flex: 1 }}><Text style={st.bold}>{title}</Text>{!!sub && <Text style={st.muted}>{sub}</Text>}</View>
    </View>
  );
}

// what changed, in one block, for both sides
function ScopeSummary({ r }: { r: any }) {
  const jid = r.scope_job || r.job_type_id;
  const lines = !!reqLines(r);
  return (
    <View style={{ gap: 4, marginTop: 8 }}>
      {Number(r.scope_job) && Number(r.scope_job) !== Number(r.job_type_id) ? <Text style={st.line}>{t("scope_item")}: <Text style={st.lineB}>{jobType(jid)?.name_ar}</Text></Text> : null}
      {Number(r.scope_level) > 1 && <Text style={st.line}>{t("scope_level")}: <Text style={st.lineB}>{t("scope_l" + r.scope_level)}</Text></Text>}
      {!lines && unitOf(jobType(jid)) !== "job" && <Text style={st.line}>{t("qty_measured")}: <Text style={st.lineB}>{numD(Number(r.qty_proposed))} {unitOfReq(r, jid)}</Text></Text>}
      {!!r.scope_reason && <Text style={st.reason}>«{r.scope_reason}»</Text>}
    </View>
  );
}

export function TechQtyCard({ r, onDone }: { r: any; onDone: () => void }) {
  const lines = !!reqLines(r);
  const services = store.jobTypes.filter((j: any) => j.service === r.service && j.active && (!j.is_inspection || j.id === r.job_type_id));
  const [open, setOpen] = useState(!!r.qty_unsure);
  const [edit, setEdit] = useState(false);
  const [level, setLevel] = useState(String(r.scope_level || 1));
  const [jid, setJid] = useState<number>(Number(r.scope_job || r.job_type_id));
  const [pickJob, setPickJob] = useState(false);
  const [qty, setQty] = useState(r.qty_proposed ? String(Number(r.qty_proposed)) : String(Number(r.quantity || 1)));
  const [reason, setReason] = useState(r.scope_reason || "");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (r.qty_status === "rejected") return <View style={st.card}><Header title={t("qty_rejected_t")} sub={t("qty_rejected_tech", { f: money(r.final_price) })} /></View>;
  if (r.qty_status === "approved") return <View style={[st.card, st.ok]}><Header title={t("scope_approved_t")} sub={t("scope_new_price", { p: money(r.final_price) })} /><ScopeSummary r={r} /></View>;
  if (!OPEN.includes(r.status)) return null;

  if (r.qty_status === "pending" && !edit) return (
    <View style={[st.card, st.wait]}>
      <Header title={t("qty_wait_t")} sub={t("scope_new_price", { p: money(r.qty_price) })} icon="clock-outline" />
      <ScopeSummary r={r} />
      <Button kind="link" title={t("qty_edit")} onPress={() => { setEdit(true); setOpen(true); }} />
    </View>
  );

  if (!open) return (
    <Pressable style={st.opener} onPress={() => setOpen(true)}>
      <Icon name="tune-variant" size={18} color={C.brandDark} />
      <View style={{ flex: 1 }}><Text style={st.bold}>{t("scope_open")}</Text><Text style={st.muted}>{t("scope_open_sub")}</Text></View>
      <Icon name="chevron-left" size={18} color={C.muted} />
    </Pressable>
  );

  const j: JobType | undefined = jobType(jid);
  const perUnit = !lines && unitOf(j) !== "job";
  const q = perUnit ? Math.max(1, Number(toEn(qty)) || 1) : 1;
  const mult = levelMult(Number(level));
  const ratio = Number(r.final_price) / (Number(r.app_price) || Number(r.final_price) || 1);
  const act = lines ? Number(r.app_price) * mult : j ? fairMarket(j, q, jid === Number(r.job_type_id) ? r.answers || {} : {}, r.when_text) * mult : 0;
  const preview = Math.round((act * ratio) / 10) * 10;
  const changed = mult !== 1 || jid !== Number(r.job_type_id);

  const send = async () => {
    setErr(null);
    if (changed && reason.trim().length < 3) { setErr(t("scope_e_reason")); return; }
    if (perUnit && !(Number(toEn(qty)) > 0)) { setErr(t("qty_e")); return; }
    setBusy(true);
    try {
      const url = photo ? await uploadPhoto(photo, "scope") : null;
      const { error } = await sb.rpc("propose_scope", { p_request: r.id, p_level: Number(level), p_job: lines ? null : jid, p_qty: perUnit ? q : null, p_reason: reason.trim() || null, p_photo: url });
      if (error) throw error;
      setEdit(false); onDone();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };

  return (
    <View style={st.card}>
      <Header title={t(r.qty_unsure ? "qty_set_t" : "scope_t")} sub={t(r.qty_unsure ? "qty_set_sub" : "scope_sub")} />
      <Text style={st.label}>{t("scope_level")}</Text>
      <Segmented value={level} onChange={setLevel} options={[1, 2, 3].map((l) => ({ value: String(l), label: t("scope_l" + l) }))} />
      <Text style={st.hint}>{t("scope_l" + level + "_sub", { m: numD(levelMult(Number(level))) })}</Text>
      {!lines && (
        <>
          <Text style={st.label}>{t("scope_item")}</Text>
          <Pressable style={st.itemRow} onPress={() => setPickJob(!pickJob)}>
            <Text style={[st.bold, { flex: 1 }]}>{j?.name_ar}</Text>
            <Text style={st.change}>{t(pickJob ? "close" : "scope_change_item")}</Text>
          </Pressable>
          {pickJob && (
            <View style={st.wrap}>
              {services.map((x) => <Chip key={x.id} label={x.name_ar} on={x.id === jid} onPress={() => { setJid(x.id); setPickJob(false); }} />)}
            </View>
          )}
        </>
      )}
      {perUnit && (
        <>
          <Text style={st.label}>{t("qty_measured")}</Text>
          <View style={st.rowC}>
            <Field value={qty} onChangeText={setQty} keyboardType="decimal-pad" placeholder="0" style={{ flex: 1, minWidth: 0, textAlign: "center", fontSize: 20, fontWeight: "800" }} />
            <Text style={st.unit}>{uLabel(j)}</Text>
          </View>
        </>
      )}
      <Text style={st.label}>{t("scope_reason")}{changed ? " *" : ""}</Text>
      <Field value={reason} onChangeText={setReason} multiline placeholder={t("scope_reason_ph")} style={{ height: 72, paddingTop: 12, textAlignVertical: "top" }} maxLength={300} />
      <Pressable style={[st.photo, photo && st.photoOn]} onPress={async () => { const [p] = await pickPhotos(1); if (p) setPhoto(p); }}>
        {photo ? <Image source={{ uri: photo }} style={st.thumb} /> : <Icon name="camera-outline" size={20} color={C.muted} />}
        <Text style={[st.muted, { flex: 1 }]}>{photo ? t("up_done") : t("scope_photo")}</Text>
      </Pressable>
      <View style={st.previewBox}>
        <Text style={st.muted}>{t("scope_was", { p: money(r.final_price) })}</Text>
        <Text style={st.previewV}>{money(preview)}</Text>
      </View>
      <ErrorNote text={err} />
      <Button kind="brand" title={t("qty_send")} loading={busy} onPress={send} />
      {!r.qty_unsure && <Button kind="link" title={t("close")} onPress={() => { setOpen(false); setEdit(false); }} />}
    </View>
  );
}

export function CustomerQtyCard({ r, onDone }: { r: any; onDone: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (r.qty_status === "rejected") return <View style={st.card}><Header title={t("qty_rejected_t")} sub={t("qty_rejected_cust", { f: money(r.final_price) })} /></View>;
  if (r.qty_status === "approved" && (Number(r.scope_mult) > 1 || (r.scope_job && Number(r.scope_job) !== Number(r.job_type_id)) || r.scope_orig_price))
    return <View style={[st.card, st.ok]}><Header title={t("scope_approved_t")} sub={t("scope_new_price", { p: money(r.final_price) })} /><ScopeSummary r={r} /></View>;
  if (r.qty_status !== "pending" || !OPEN.includes(r.status)) return null;
  const fee = Number(r.inspection_fee ?? store.settings.inspection_fee ?? 150);
  const answer = async (yes: boolean) => {
    if (!yes && !(await confirmBox(t("qty_reject_q"), t("qty_reject_sub", { f: money(fee) }), t("qty_reject"), "رجوع", true))) return;
    setBusy(yes ? "y" : "n"); setErr(null);
    try { const { error } = await sb.rpc("answer_quantity", { p_request: r.id, p_accept: yes }); if (error) throw error; onDone(); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };
  return (
    <View style={[st.card, st.ask]}>
      <Header title={t("scope_ask_t")} sub={t("qty_ask_sub")} />
      <ScopeSummary r={r} />
      <View style={st.figures}>
        <View style={st.fig}><Text style={[st.figV, { color: C.muted, textDecorationLine: "line-through" }]}>{money(r.final_price)}</Text><Text style={st.muted}>{t("scope_old_price")}</Text></View>
        <View style={st.fig}><Text style={[st.figV, { color: C.brandDark }]}>{money(r.qty_price)}</Text><Text style={st.muted}>{t("qty_new_price")}</Text></View>
      </View>
      {!!r.qty_photo && <Pressable onPress={() => Linking.openURL(r.qty_photo)}><Image source={{ uri: r.qty_photo }} style={st.photoBig} /></Pressable>}
      <ErrorNote text={err} />
      <View style={[st.rowC, { marginTop: 10 }]}>
        <View style={{ flex: 1 }}><Button kind="brand" title={t("qty_accept")} loading={busy === "y"} onPress={() => answer(true)} /></View>
        <View style={{ flex: 1 }}><Button kind="outline" title={t("qty_reject")} loading={busy === "n"} onPress={() => answer(false)} /></View>
      </View>
      <Text style={[st.muted, { textAlign: "center", marginTop: 6 }]}>{t("qty_reject_note", { f: money(fee) })}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5", marginBottom: 12 },
  ok: { borderColor: C.brandSoft },
  wait: { backgroundColor: C.warnSoft, borderColor: "#FDE7B0" },
  ask: { borderColor: C.brand, borderWidth: 1.5 },
  opener: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5", borderStyle: "dashed", marginBottom: 12 },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  ic: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  label: { ...rtl, fontSize: 13, fontWeight: "800", color: C.text, marginTop: 14, marginBottom: 6 },
  hint: { ...rtl, fontSize: 12, color: C.muted, marginTop: 6 },
  line: { ...rtl, fontSize: 13.5, color: C.muted },
  lineB: { fontWeight: "800", color: C.text },
  reason: { ...rtl, fontSize: 13.5, color: C.text, backgroundColor: C.bg, borderRadius: R.sm, padding: 10, marginTop: 4, lineHeight: 20 },
  itemRow: { flexDirection: row, alignItems: "center", gap: 8, borderWidth: 1.5, borderColor: C.line, borderRadius: R.md, padding: 12 },
  change: { fontSize: 13, fontWeight: "800", color: C.brandDark },
  wrap: { flexDirection: row, flexWrap: "wrap", gap: 8, marginTop: 8 },
  rowC: { flexDirection: row, alignItems: "center", gap: 10 },
  unit: { fontSize: 15, fontWeight: "700", color: C.text, minWidth: 40 },
  photo: { flexDirection: row, alignItems: "center", gap: 10, padding: 10, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, borderStyle: "dashed", marginTop: 10 },
  photoOn: { borderStyle: "solid", borderColor: C.brand, backgroundColor: C.brandSoft },
  thumb: { width: 40, height: 40, borderRadius: 8 },
  photoBig: { width: "100%", height: 160, borderRadius: R.md, marginTop: 10 },
  previewBox: { flexDirection: row, alignItems: "center", justifyContent: "space-between", backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginTop: 12 },
  previewV: { fontSize: 20, fontWeight: "900", color: C.brandDark },
  figures: { flexDirection: row, gap: 10, marginTop: 12 },
  fig: { flex: 1, backgroundColor: C.bg, borderRadius: R.md, padding: 12, alignItems: "center", gap: 2 },
  figV: { fontSize: 19, fontWeight: "900", color: C.ink },
});
