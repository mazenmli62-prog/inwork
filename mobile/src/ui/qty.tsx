import { useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { sb } from "../supabase";
import { jobType, uLabel, unitOf } from "../data";
import { friendlyError, money, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Field } from "./kit";
import { Icon } from "./svc";
import { confirmBox } from "./confirm";
import { pickPhotos, uploadPhoto } from "./jobbits";

// Unknown quantity at booking: the technician measures it at the inspection and the customer approves the new price.
const OPEN = ["assigned", "on_the_way", "arrived"];
export const qtyGate = (r: any) => !!r.qty_unsure && r.qty_status !== "approved";
const unitOfReq = (r: any) => uLabel(jobType(r.job_type_id));

function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={st.head}>
      <View style={st.ic}><Icon name="ruler-square" size={20} color={C.brandDark} /></View>
      <View style={{ flex: 1 }}><Text style={st.bold}>{title}</Text>{!!sub && <Text style={st.muted}>{sub}</Text>}</View>
    </View>
  );
}

export function TechQtyCard({ r, onDone }: { r: any; onDone: () => void }) {
  const [qty, setQty] = useState(r.qty_proposed ? String(Number(r.qty_proposed)) : "");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  if (!r.qty_unsure) return null;
  if (r.qty_status === "rejected") return <View style={st.card}><Header title={t("qty_rejected_t")} sub={t("qty_rejected_tech", { f: money(r.final_price) })} /></View>;
  if (r.qty_status === "approved") return <View style={[st.card, st.ok]}><Header title={t("qty_approved_t")} sub={t("qty_line", { q: numD(Number(r.quantity)), u: unitOfReq(r), p: money(r.final_price) })} /></View>;
  if (!OPEN.includes(r.status)) return null;
  const u = unitOf(jobType(r.job_type_id));

  if (r.qty_status === "pending" && !edit) return (
    <View style={[st.card, st.wait]}>
      <Header title={t("qty_wait_t")} sub={t("qty_line", { q: numD(Number(r.qty_proposed)), u: unitOfReq(r), p: money(r.qty_price) })} />
      <Button kind="link" title={t("qty_edit")} onPress={() => setEdit(true)} />
    </View>
  );

  const send = async () => {
    setErr(null);
    const q = Number(qty.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))));
    if (!(q > 0)) { setErr(t("qty_e")); return; }
    setBusy(true);
    try {
      const url = photo ? await uploadPhoto(photo, "qty") : null;
      const { error } = await sb.rpc("propose_quantity", { p_request: r.id, p_qty: q, p_photo: url });
      if (error) throw error;
      setEdit(false); onDone();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };

  return (
    <View style={st.card}>
      <Header title={t("qty_set_t")} sub={t("qty_set_sub")} />
      <View style={[st.rowC, { marginTop: 10 }]}>
        <Field value={qty} onChangeText={setQty} keyboardType={u === "m" || u === "m2" ? "decimal-pad" : "number-pad"} placeholder="0" style={{ flex: 1, textAlign: "center", fontSize: 20, fontWeight: "800" }} />
        <Text style={st.unit}>{unitOfReq(r)}</Text>
      </View>
      <Pressable style={[st.photo, photo && st.photoOn]} onPress={async () => { const [p] = await pickPhotos(1); if (p) setPhoto(p); }}>
        {photo ? <Image source={{ uri: photo }} style={st.thumb} /> : <Icon name="camera-outline" size={20} color={C.muted} />}
        <Text style={[st.muted, { flex: 1 }]}>{photo ? t("up_done") : t("qty_photo")}</Text>
      </Pressable>
      <ErrorNote text={err} />
      <Button kind="brand" title={t("qty_send")} loading={busy} onPress={send} />
    </View>
  );
}

export function CustomerQtyCard({ r, onDone }: { r: any; onDone: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!r.qty_unsure) return null;
  if (r.qty_status === "rejected") return <View style={st.card}><Header title={t("qty_rejected_t")} sub={t("qty_rejected_cust", { f: money(r.final_price) })} /></View>;
  if (r.qty_status !== "pending" || !OPEN.includes(r.status)) return null;
  const answer = async (yes: boolean) => {
    if (!yes && !(await confirmBox(t("qty_reject_q"), t("qty_reject_sub", { f: money(r.inspection_fee ?? 0) }), t("qty_reject"), "رجوع", true))) return;
    setBusy(yes ? "y" : "n"); setErr(null);
    try { const { error } = await sb.rpc("answer_quantity", { p_request: r.id, p_accept: yes }); if (error) throw error; onDone(); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };
  return (
    <View style={[st.card, st.ask]}>
      <Header title={t("qty_ask_t")} sub={t("qty_ask_sub")} />
      <View style={st.figures}>
        <View style={st.fig}><Text style={st.figV}>{numD(Number(r.qty_proposed))} {unitOfReq(r)}</Text><Text style={st.muted}>{t("qty_measured")}</Text></View>
        <View style={st.fig}><Text style={[st.figV, { color: C.brandDark }]}>{money(r.qty_price)}</Text><Text style={st.muted}>{t("qty_new_price")}</Text></View>
      </View>
      {!!r.qty_photo && <Pressable onPress={() => Linking.openURL(r.qty_photo)}><Image source={{ uri: r.qty_photo }} style={st.photoBig} /></Pressable>}
      <Text style={[st.muted, { marginTop: 8 }]}>{t("qty_was", { p: money(r.final_price) })}</Text>
      <ErrorNote text={err} />
      <View style={[st.rowC, { marginTop: 6 }]}>
        <View style={{ flex: 1 }}><Button kind="brand" title={t("qty_accept")} loading={busy === "y"} onPress={() => answer(true)} /></View>
        <View style={{ flex: 1 }}><Button kind="outline" title={t("qty_reject")} loading={busy === "n"} onPress={() => answer(false)} /></View>
      </View>
      <Text style={[st.muted, { textAlign: "center", marginTop: 6 }]}>{t("qty_reject_note", { f: money(r.inspection_fee ?? 0) })}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5", marginBottom: 12 },
  ok: { borderColor: C.brandSoft },
  wait: { backgroundColor: C.warnSoft, borderColor: "#FDE7B0" },
  ask: { borderColor: C.brand, borderWidth: 1.5 },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  ic: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  rowC: { flexDirection: row, alignItems: "center", gap: 10 },
  unit: { fontSize: 15, fontWeight: "700", color: C.text, minWidth: 40 },
  photo: { flexDirection: row, alignItems: "center", gap: 10, padding: 10, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, borderStyle: "dashed", marginTop: 10 },
  photoOn: { borderStyle: "solid", borderColor: C.brand, backgroundColor: C.brandSoft },
  thumb: { width: 40, height: 40, borderRadius: 8 },
  photoBig: { width: "100%", height: 160, borderRadius: R.md, marginTop: 10 },
  figures: { flexDirection: row, gap: 10, marginTop: 12 },
  fig: { flex: 1, backgroundColor: C.bg, borderRadius: R.md, padding: 12, alignItems: "center", gap: 2 },
  figV: { fontSize: 19, fontWeight: "900", color: C.ink },
});
