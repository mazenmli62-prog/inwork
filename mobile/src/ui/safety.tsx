import { useEffect, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { sb, normPhone } from "../supabase";
import { store } from "../data";
import { T, friendlyError, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Field, Label } from "./kit";
import { Icon } from "./svc";
import { confirmBox, notice } from "./confirm";

function Sheet({ visible, onClose, title, sub, children }: { visible: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.back}><View style={s.sheet}>
        <Text style={s.t}>{title}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}
        {children}
        <Button kind="link" title="رجوع" onPress={onClose} />
      </View></View>
    </Modal>
  );
}

const REASONS = ["rr_abuse", "rr_harass", "rr_fraud", "rr_content", "rr_other"];
// report the other person in a shared request
export function ReportUser({ visible, requestId, onClose }: { visible: boolean; requestId: string; onClose: () => void }) {
  const [why, setWhy] = useState<string | null>(null);
  const [more, setMore] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (visible) { setWhy(null); setMore(""); setErr(null); } }, [visible]);
  const send = async () => {
    if (!why) { setErr(t("rep_pick")); return; }
    setBusy(true); setErr(null);
    try {
      const { error } = await sb.rpc("report_user", { p_request: requestId, p_reason: t(why), p_details: more });
      if (error) throw error;
      onClose(); notice(t("rep_sent"));
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t("rep_user")} sub={t("rep_user_sub")}>
      <View style={{ marginTop: 10 }}>
        {REASONS.map((k) => (
          <Pressable key={k} style={[s.opt, why === k && s.optOn]} onPress={() => { setWhy(k); setErr(null); }} accessibilityRole="radio" accessibilityState={{ checked: why === k }}>
            <Icon name={why === k ? "radiobox-marked" : "radiobox-blank"} size={20} color={why === k ? C.brand : C.muted} />
            <Text style={s.optT}>{t(k)}</Text>
          </Pressable>
        ))}
      </View>
      <Field value={more} onChangeText={setMore} placeholder={t("rep_details")} multiline maxLength={1000} style={{ height: 76, paddingTop: 12, textAlignVertical: "top", marginTop: 6 }} />
      <ErrorNote text={err} />
      <Button title={t("send")} loading={busy} onPress={send} />
    </Sheet>
  );
}

export function BlockedList({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [list, setList] = useState<any[] | null>(null);
  const load = () => sb.rpc("my_blocks").then(({ data }) => setList(data || []));
  useEffect(() => { if (visible) load(); }, [visible]);
  const undo = async (id: string) => { const { error } = await sb.rpc("unblock_user", { p_user: id }); if (error) notice(friendlyError(error)); else load(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t("blk_list")}>
      {list && !list.length && <Text style={s.sub}>{t("blk_none")}</Text>}
      {(list || []).map((x) => (
        <View key={x.id} style={s.item}>
          <Text style={[s.optT, { flex: 1, fontWeight: "700" }]}>{x.full_name}</Text>
          <Pressable onPress={() => undo(x.id)} style={s.undo}><Text style={s.undoT}>{t("unblk")}</Text></Pressable>
        </View>
      ))}
    </Sheet>
  );
}

export function ChangePassword({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [old, setOld] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (visible) { setOld(""); setPw(""); setErr(null); } }, [visible]);
  const save = async () => {
    setErr(null);
    if (pw.length < 6) { setErr(T.e_pw); return; }
    setBusy(true);
    try {
      const { data: { session } } = await sb.auth.getSession();
      const { error: bad } = await sb.auth.signInWithPassword({ email: session!.user.email!, password: old });
      if (bad) throw /Invalid login/i.test(bad.message) ? new Error(t("cpw_bad")) : bad;
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) throw error;
      onClose(); notice(t("cpw_done"));
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t("cpw")}>
      <Label>{t("cpw_old")}</Label><Field value={old} onChangeText={setOld} secureTextEntry autoComplete="current-password" />
      <Label>{t("cpw_new")}</Label><Field value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" />
      <ErrorNote text={err} />
      <Button title={t("save")} loading={busy} onPress={save} />
    </Sheet>
  );
}

// admin: a temporary password, sent only to the registered number
export function ResetPassword({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (visible) { setPhone(""); setRes(null); setErr(null); } }, [visible]);
  const go = async () => {
    setErr(null); const p = normPhone(phone);
    if (!/^01\d{9}$/.test(p)) { setErr(T.e_phone); return; }
    setBusy(true);
    try { const { data, error } = await sb.rpc("admin_reset_password", { p_phone: p }); if (error) throw error; setRes({ ...data, phone: p }); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={res ? t("rst_ready", { n: res.name || "" }) : t("rst")} sub={res ? t("rst_once") : t("rst_sub")}>
      {res ? (
        <>
          <Text selectable style={s.code}>{res.password}</Text>
          <Button kind="brand" title={t("rst_send")} onPress={() => Linking.openURL(`https://wa.me/2${res.phone}?text=${encodeURIComponent(t("rst_msg", { n: res.name || "", w: res.password }))}`)} />
        </>
      ) : (
        <>
          <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01012345678" style={{ marginTop: 12 }} />
          <ErrorNote text={err} />
          <Button title={t("rst_go")} loading={busy} onPress={go} />
        </>
      )}
    </Sheet>
  );
}

// admin: carries out a deletion request that came from the registered number
export function DeleteForUser({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (visible) { setPhone(""); setErr(null); } }, [visible]);
  const go = async () => {
    setErr(null); const p = normPhone(phone);
    if (!/^01\d{9}$/.test(p)) { setErr(T.e_phone); return; }
    if (!(await confirmBox(t("adel_ok"), p, t("adel_ok"), "رجوع", true))) return;
    setBusy(true);
    try { const { error } = await sb.rpc("admin_delete_account", { p_phone: p }); if (error) throw error; onClose(); notice(t("adel_done")); }
    catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t("adel")} sub={t("adel_sub")}>
      <Field value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01012345678" style={{ marginTop: 12 }} />
      <ErrorNote text={err} />
      <Button title={t("adel_ok")} loading={busy} onPress={go} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: "rgba(11,21,38,.55)", justifyContent: "center", padding: 20 },
  sheet: { backgroundColor: "#fff", borderRadius: R.xl, padding: 20 },
  t: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text },
  sub: { ...rtl, fontSize: 13, color: C.muted, lineHeight: 20, marginTop: 6 },
  opt: { flexDirection: row, alignItems: "center", gap: 10, padding: 11, borderRadius: R.md, borderWidth: 1, borderColor: C.line, marginBottom: 7 },
  optOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  optT: { ...rtl, fontSize: 14.5, color: C.text },
  item: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  undo: { backgroundColor: C.bg, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  undoT: { fontSize: 13, fontWeight: "700", color: C.ink },
  code: { fontSize: 30, fontWeight: "900", letterSpacing: 4, color: C.ink, textAlign: "center", backgroundColor: C.bg, borderRadius: R.md, paddingVertical: 16, marginTop: 14 },
});
