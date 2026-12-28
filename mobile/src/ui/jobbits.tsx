import { useState } from "react";
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { sb } from "../supabase";
import { store } from "../data";
import { friendlyError, money, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { FLOW, FLOW_CLEAN, FLOW_QUOTE, MAT_SUGG, MAT_UNITS, Mat, STEP_OF, feeMax, feeSuggest, fmtQty, matList, matUnit, partsFee, partsTotal } from "../job";
import { Button, Chip, ErrorNote, Field } from "./kit";
import { Icon } from "./svc";
import { notice } from "./confirm";

// two steps from agreement to the end of the work
export function TrackStepper({ status, quote, service }: { status: string; quote?: boolean; service?: string }) {
  const idx = STEP_OF[status] ?? -1;
  return (
    <View style={s.track}>
      <View style={s.trackLine}><View style={[s.trackFill, { width: `${Math.max(0, idx) * 50}%` }]} /></View>
      {(quote ? FLOW_QUOTE : service === "cleaning" ? FLOW_CLEAN : FLOW).map((label, i) => (
        <View key={i} style={s.trackStep}>
          <View style={[s.trackDot, i <= idx && s.trackDotOn]}>{i <= idx && <Icon name="check" size={14} color="#fff" />}</View>
          <Text style={[s.trackText, i <= idx && { color: C.ink, fontWeight: "800" }]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

export function ContactRow({ phone, label, chatTo, locked }: { phone: string | null; label: string; chatTo: () => void; locked: string }) {
  return (
    <>
      {!phone && <View style={s.lock}><Icon name="shield-lock-outline" size={15} color={C.muted} /><Text style={s.lockText}>{locked}</Text></View>}
      <View style={s.contact}>
        <Pressable style={[s.cBtn, s.cDark, !phone && { opacity: 0.45 }]} disabled={!phone} onPress={() => phone && Linking.openURL(`tel:${phone}`)}>
          <Icon name={phone ? "phone" : "shield-lock-outline"} size={18} color="#fff" /><Text style={s.cDarkT}>{label}</Text>
        </Pressable>
        <Pressable style={[s.cBtn, s.cLight]} onPress={chatTo}>
          <Icon name="message-text-outline" size={18} color={C.ink} /><Text style={s.cLightT}>{t("chat")}</Text>
        </Pressable>
      </View>
    </>
  );
}

export async function pickPhotos(max: number) {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: max > 1, selectionLimit: max, quality: 0.8 });
  return res.canceled ? [] : res.assets.map((a) => a.uri).slice(0, max);
}
export async function uploadPhoto(uri: string, tag: string) {
  const small = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1280 } }], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
  const buf = await (await fetch(small.uri)).arrayBuffer();
  const path = `${store.profile!.id}/${Date.now()}_${tag}.jpg`;
  const { error } = await sb.storage.from("photos").upload(path, buf, { contentType: "image/jpeg" });
  if (error) throw error;
  return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
}

// a short form for a problem, an inspection note or a guarantee claim
export function ReportSheet({ visible, title, hint, onClose, onSend }: { visible: boolean; title: string; hint: string; onClose: () => void; onSend: (text: string, photos: string[]) => Promise<void> }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    setErr(null);
    if (!text.trim()) { setErr(title); return; }
    setBusy(true);
    try {
      const urls: string[] = [];
      for (let i = 0; i < photos.length; i++) urls.push(await uploadPhoto(photos[i], "r" + i));
      await onSend(text.trim(), urls);
      setText(""); setPhotos([]); onClose();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.grab} />
          <Text style={s.sheetT}>{title}</Text>
          <Text style={s.sheetS}>{hint}</Text>
          <Field value={text} onChangeText={setText} multiline style={{ height: 110, paddingTop: 12, textAlignVertical: "top", marginTop: 12 }} />
          <View style={[s.wrap, { marginTop: 10 }]}>
            {photos.map((p, i) => <Pressable key={p} onPress={() => setPhotos((x) => x.filter((_, k) => k !== i))}><Image source={{ uri: p }} style={s.ph} /></Pressable>)}
            {photos.length < 3 && <Pressable style={s.phAdd} onPress={async () => setPhotos([...photos, ...(await pickPhotos(3 - photos.length))].slice(0, 3))}><Icon name="camera" size={22} color={C.muted} /></Pressable>}
          </View>
          <ErrorNote text={err} />
          <Button title={t("send")} loading={busy} onPress={send} />
          <Button kind="link" title="رجوع" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

// the parts list: the technician writes it, the customer decides who buys
export function MaterialsCard({ r, role, onChanged }: { r: any; role: "customer" | "tech"; onChanged: () => void }) {
  const items = matList(r), tot = partsTotal(r), fee = partsFee(r), withFee = tot + fee;
  const open = ["assigned", "on_the_way", "arrived", "working", "review"].includes(r.status);
  const k = role === "customer" && tot > 0 ? withFee / tot : 1;
  const [busy, setBusy] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [eta, setEta] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); onChanged(); } catch (e) { notice(friendlyError(e)); } finally { setBusy(null); } };
  const choose = (mode: "tech" | "self") => run(mode, async () => {
    const { error } = await sb.rpc("choose_parts", { p_request: r.id, p_mode: mode });
    if (error) throw error;
  });
  const sendEta = (key: string) => run("eta", async () => {
    const { error } = await sb.from("messages").insert({ request_id: r.id, sender_id: store.profile!.id, body: t("parts_eta_msg", { w: t(key) }) });
    if (error) throw error;
    setEta(key);
  });
  if (role === "customer" && !items.length) {
    return <View style={s.card}><View style={s.head}><View style={s.ic}><Icon name="format-list-bulleted" size={20} color={C.warn} /></View><View style={{ flex: 1 }}><Text style={s.h}>{t("mat_title")}</Text><Text style={s.muted}>{t("mat_wait_cust")}</Text></View></View></View>;
  }
  return (
    <View style={s.card}>
      <View style={s.head}>
        <View style={s.ic}><Icon name="format-list-bulleted" size={20} color={C.warn} /></View>
        <View style={{ flex: 1 }}><Text style={s.h}>{t("mat_title")}</Text>{!items.length && <Text style={s.muted}>{t("mat_empty_tech")}</Text>}</View>
        {role === "tech" && open && (
          <Pressable style={s.editBtn} onPress={() => setEdit(true)}><Icon name={items.length ? "pencil" : "plus"} size={16} color={C.ink} /><Text style={s.editT}>{t(items.length ? "mat_edit" : "mat_add")}</Text></Pressable>
        )}
      </View>
      {items.length > 0 && (
        <View style={{ marginTop: 10 }}>
          {items.map((m, i) => (
            <View key={i} style={s.mRow}>
              <Text style={s.mN}>{numD(i + 1)}</Text>
              <View style={{ flex: 1 }}><Text style={s.mName}>{m.name}</Text><Text style={s.muted}>{numD(fmtQty(m.qty))} {matUnit(m.unit)}{m.note ? ` • ${m.note}` : ""}</Text></View>
              <Text style={s.mP}>{Number(m.price) > 0 ? money(Math.round(Number(m.price) * Number(m.qty) * k)) : "—"}</Text>
            </View>
          ))}
          <View style={[s.mRow, { borderBottomWidth: 0 }]}><Text style={[s.mName, { flex: 1 }]}>{t("parts_total")}</Text><Text style={s.mTot}>{money(role === "customer" ? withFee : tot)}</Text></View>
          {fee > 0 && role === "tech" && <View style={[s.mRow, { borderBottomWidth: 0 }]}><View style={{ flex: 1 }}><Text style={s.mName}>{t("fee_line")}</Text><Text style={s.muted}>{t("fee_line_sub_t")}</Text></View><Text style={s.mTot}>{money(fee)}</Text></View>}
        </View>
      )}
      {r.parts_mode === "tech" ? (
        <View style={[s.done, s.doneOk]}>
          <Icon name="check-circle" size={18} color={C.brandDark} />
          <View style={{ flex: 1 }}><Text style={s.doneT}>{t(role === "tech" ? "parts_tech_yes_t" : "parts_tech_yes", { n: money(withFee) })}</Text><Text style={s.muted}>{t("parts_pay_note")}</Text></View>
          {role === "customer" && open && <Pressable onPress={() => choose("self")}><Text style={s.link}>{t("parts_change")}</Text></Pressable>}
        </View>
      ) : r.parts_mode === "self" ? (
        <>
          <View style={s.done}>
            <Icon name="storefront-outline" size={18} color={C.ink} />
            <View style={{ flex: 1 }}><Text style={s.doneT}>{t(role === "tech" ? "parts_self_t" : "parts_self")}</Text><Text style={s.muted}>{t(role === "tech" ? "parts_self_t_sub" : "parts_self_sub")}</Text></View>
            {role === "customer" && open && <Pressable onPress={() => choose("tech")}><Text style={s.link}>{t("parts_change")}</Text></Pressable>}
          </View>
          {role === "customer" && open && (
            <View style={{ marginTop: 12 }}>
              <Text style={s.mName}>{t("parts_eta_q")}</Text>
              <View style={[s.wrap, { marginTop: 8 }]}>{["eta_1h", "eta_2h", "eta_eve", "eta_tmr"].map((x) => <Chip key={x} label={t(x)} on={eta === x} onPress={() => sendEta(x)} />)}</View>
            </View>
          )}
        </>
      ) : role === "customer" && open ? (
        <View style={{ marginTop: 12 }}>
          <Text style={s.mName}>{t("parts_who")}</Text>
          <Button kind="brand" title={t("parts_by_tech", { n: money(withFee) })} loading={busy === "tech"} onPress={() => choose("tech")} />
          <Button kind="outline" title={t("parts_by_me")} loading={busy === "self"} onPress={() => choose("self")} />
        </View>
      ) : role === "tech" && items.length ? (
        <View style={[s.done, s.doneWait]}><Icon name="clock-outline" size={18} color={C.warn} /><Text style={[s.doneT, { flex: 1 }]}>{t("parts_waiting")}</Text></View>
      ) : null}
      {role === "tech" && <MaterialsEditor r={r} visible={edit} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); onChanged(); }} />}
    </View>
  );
}

function MaterialsEditor({ r, visible, onClose, onSaved }: { r: any; visible: boolean; onClose: () => void; onSaved: () => void }) {
  const blank = (): Mat => ({ name: "", qty: 1, unit: "pc", note: "", price: 0 });
  const [rows, setRows] = useState<Mat[]>(() => (matList(r).length ? matList(r).map((m) => ({ ...m })) : [blank()]));
  const [fee, setFee] = useState<string>(Number(r.parts_fee) > 0 ? String(r.parts_fee) : "");
  const [feeTouched, setFeeTouched] = useState(Number(r.parts_fee) > 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tot = rows.reduce((a, x) => a + (Number(x.price) || 0) * (Number(x.qty) || 0), 0);
  const shownFee = feeTouched ? fee : tot > 0 ? String(feeSuggest(tot)) : "";
  const set = (i: number, p: Partial<Mat>) => setRows((rs) => rs.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const save = async () => {
    setErr(null);
    const items = rows.filter((x) => x.name.trim()).map((x) => ({ ...x, name: x.name.trim(), qty: Number(x.qty) || 1, price: Number(x.price) || 0 }));
    const f = Math.max(0, Math.round(Number(shownFee) || 0));
    if (f > feeMax(tot)) { setErr(t("fee_too_high", { x: money(feeMax(tot)) })); return; }
    setBusy(true);
    try {
      const { error } = await sb.rpc("set_materials", { p_request: r.id, p_items: items, p_fee: f });
      if (error) throw error;
      notice(t("mat_sent"));
      onSaved();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={[s.head, { marginBottom: 6 }]}>
          <View style={{ flex: 1 }}><Text style={[s.h, { fontSize: 20 }]}>{t("mat_title")}</Text><Text style={s.muted}>{t("mat_editor_sub")}</Text></View>
          <Pressable onPress={onClose} hitSlop={10}><Icon name="close" size={24} color={C.ink} /></Pressable>
        </View>
        <View style={[s.wrap, { marginVertical: 10 }]}>
          {(MAT_SUGG[r.service] || []).map((x) => (
            <Chip key={x} label={"+ " + x} onPress={() => setRows((rs) => { const e = rs.findIndex((y) => !y.name); if (e >= 0) return rs.map((y, k) => (k === e ? { ...y, name: x } : y)); return [...rs, { ...blank(), name: x }]; })} />
          ))}
        </View>
        {rows.map((m, i) => (
          <View key={i} style={s.edRow}>
            <View style={s.head}>
              <Field value={m.name} onChangeText={(v) => set(i, { name: v })} placeholder={t("mat_item_ph")} maxLength={80} style={{ flex: 1, minWidth: 0 }} />
              <Pressable onPress={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, k) => k !== i) : [blank()]))} hitSlop={8}><Icon name="trash-can-outline" size={22} color={C.danger} /></Pressable>
            </View>
            <View style={[s.head, { marginTop: 8 }]}>
              <Field value={fmtQty(m.qty)} onChangeText={(v) => set(i, { qty: Number(v.replace(/[^\d.]/g, "")) || 0 })} keyboardType="decimal-pad" style={{ width: 74, textAlign: "center" }} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}>
                {MAT_UNITS.map((u) => <Chip key={u} label={matUnit(u)} on={m.unit === u} onPress={() => set(i, { unit: u })} />)}
              </ScrollView>
            </View>
            <View style={[s.head, { marginTop: 8 }]}>
              <Field value={m.price ? String(m.price) : ""} onChangeText={(v) => set(i, { price: Number(v.replace(/[^\d.]/g, "")) || 0 })} keyboardType="decimal-pad" placeholder={t("mat_price_ph")} style={{ flex: 1, minWidth: 0 }} />
              <Field value={m.note || ""} onChangeText={(v) => set(i, { note: v })} placeholder={t("mat_note_ph")} maxLength={120} style={{ flex: 1.4, minWidth: 0 }} />
            </View>
          </View>
        ))}
        <Button kind="outline" title={"+ " + t("mat_add_row")} onPress={() => setRows((rs) => [...rs, blank()])} />
        <Text style={[s.h, { marginTop: 20 }]}>{t("fee_l")}</Text>
        <Text style={s.muted}>{t("fee_sub")}</Text>
        <Field value={shownFee} onChangeText={(v) => { setFeeTouched(true); setFee(v.replace(/[^\d]/g, "")); }} keyboardType="number-pad" style={{ marginTop: 8 }} />
        <Text style={[s.muted, { marginTop: 6 }]}>{tot > 0 ? t("fee_hint", { s: money(feeSuggest(tot)), x: money(feeMax(tot)) }) : t("fee_hint0")}</Text>
        <ErrorNote text={err} />
        <Button title={t("mat_save")} loading={busy} onPress={save} />
      </ScrollView>
    </Modal>
  );
}

export function Loading() { return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}><ActivityIndicator color={C.brand} /></View>; }

export const s = StyleSheet.create({
  track: { flexDirection: row, justifyContent: "space-between", marginTop: 16, paddingHorizontal: 12 },
  trackLine: { position: "absolute", top: 13, left: "16.67%", right: "16.67%", height: 3, backgroundColor: C.line, borderRadius: 2 },
  trackFill: { height: 3, backgroundColor: C.brand, borderRadius: 2, alignSelf: "flex-end" },
  trackStep: { alignItems: "center", gap: 6, width: "33.33%" },
  trackDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#fff", borderWidth: 2, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  trackDotOn: { backgroundColor: C.brand, borderColor: C.brand },
  trackText: { fontSize: 12.5, color: C.muted, textAlign: "center" },
  lock: { flexDirection: row, alignItems: "center", gap: 6, marginTop: 14 },
  lockText: { ...rtl, flex: 1, fontSize: 12, color: C.muted },
  contact: { flexDirection: row, gap: 10, marginTop: 10 },
  cBtn: { flex: 1, height: 48, borderRadius: R.md, flexDirection: row, alignItems: "center", justifyContent: "center", gap: 8 },
  cDark: { backgroundColor: C.ink },
  cDarkT: { color: "#fff", fontWeight: "800", fontSize: 15 },
  cLight: { backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.line },
  cLightT: { color: C.ink, fontWeight: "800", fontSize: 15 },
  backdrop: { flex: 1, backgroundColor: "rgba(11,21,38,.55)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: 34 },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: 12 },
  sheetT: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text },
  sheetS: { ...rtl, fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 20 },
  wrap: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  ph: { width: 70, height: 70, borderRadius: R.sm },
  phAdd: { width: 70, height: 70, borderRadius: R.sm, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.line, alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, marginTop: 12, borderWidth: 1, borderColor: "#EDF1F5" },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  ic: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.warnSoft, alignItems: "center", justifyContent: "center" },
  h: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, marginTop: 2, lineHeight: 18 },
  editBtn: { flexDirection: row, alignItems: "center", gap: 4, backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  editT: { fontSize: 13, fontWeight: "800", color: C.ink },
  mRow: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  mN: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.bg, textAlign: "center", lineHeight: 22, fontSize: 12, fontWeight: "800", color: C.muted },
  mName: { ...rtl, fontSize: 14, fontWeight: "700", color: C.text },
  mP: { fontSize: 14, fontWeight: "800", color: C.ink },
  mTot: { fontSize: 16, fontWeight: "900", color: C.ink },
  done: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginTop: 12 },
  doneOk: { backgroundColor: C.brandSoft },
  doneWait: { backgroundColor: C.warnSoft },
  doneT: { ...rtl, fontSize: 13.5, fontWeight: "800", color: C.text },
  link: { color: C.brandDark, fontWeight: "800", fontSize: 13 },
  edRow: { backgroundColor: "#fff", borderRadius: R.lg, padding: 12, marginTop: 10, borderWidth: 1, borderColor: "#EDF1F5" },
});
