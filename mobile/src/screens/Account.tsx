import { useEffect, useState } from "react";
import { signOut } from "../push";
import { Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { sb } from "../supabase";
import { FREE, store } from "../data";
import { friendlyError, money, num, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { SUPPORT_WA } from "../config";
import { Button, ErrorNote, Field, Label } from "../ui/kit";
import { Icon } from "../ui/svc";
import { Avatar } from "../ui/live";
import { Head } from "../ui/head";
import { Kpi } from "../ui/tabs";
import { confirmBox, notice } from "../ui/confirm";
import { pickPhotos, uploadPhoto } from "../ui/jobbits";
import { MenuItem, SITE } from "./Help";
import { BlockedList, ChangePassword, DeleteForUser, ResetPassword } from "../ui/safety";
import { goOffline } from "../techState";

export default function Account() {
  const router = useRouter();
  const p = store.profile!;
  const isC = p.role === "customer", isT = p.role === "technician";
  const [name, setName] = useState(p.full_name || "");
  const [area, setArea] = useState(p.area || "");
  const [yrs, setYrs] = useState(p.years_exp != null ? String(p.years_exp) : "");
  const [bio, setBio] = useState(p.bio || "");
  const [avatar, setAvatar] = useState<string | undefined>(p.avatar_url);
  const [addrs, setAddrs] = useState<any[] | null>(null);
  const [promo, setPromo] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [sheet, setSheet] = useState<"pw" | "blk" | "rst" | "del" | null>(null);
  const [word, setWord] = useState("");
  const reward = Number(store.settings.referral_reward || 0);

  const loadAddrs = () => sb.from("addresses").select("*").eq("user_id", p.id).order("created_at", { ascending: false }).then(({ data }) => setAddrs(data || []));
  useEffect(() => { if (isC) loadAddrs(); }, []);

  const run = async (key: string, fn: () => Promise<void>) => {
    setErr(null); setBusy(key);
    try { await fn(); } catch (e) { setErr(friendlyError(e)); } finally { setBusy(null); }
  };
  const save = () => run("save", async () => {
    const upd: any = { full_name: name.trim() };
    if (isT) { upd.area = area.trim(); upd.years_exp = yrs === "" ? null : Math.max(0, Math.min(60, Number(yrs))); upd.bio = bio.trim().slice(0, 400); }
    const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
    if (error) throw error;
    Object.assign(p, upd); notice(t("saved"));
  });
  const changeAvatar = () => run("av", async () => {
    const [uri] = await pickPhotos(1); if (!uri) return;
    const url = await uploadPhoto(uri, "avatar");
    const { error } = await sb.from("profiles").update({ avatar_url: url }).eq("id", p.id);
    if (error) throw error;
    p.avatar_url = url; setAvatar(url);
  });
  const redeem = () => run("promo", async () => {
    if (!promo.trim()) return;
    const { data, error } = await sb.rpc("redeem_promo", { p_code: promo.trim() });
    if (error) throw error;
    notice(t("promo_ok", { n: money(Number(data)) })); setPromo("");
    const { data: me } = await sb.rpc("my_profile"); const d = Array.isArray(me) ? me[0] : me; if (d) Object.assign(p, d);
  });
  const logout = async () => {
    if (!(await confirmBox(t("logout_q"), t("logout_sub"), t("logout_ok"), "رجوع", true))) return;
    if (isT) await goOffline().catch(() => {});
    await signOut();
  };
  const deleteAccount = () => run("del", async () => {
    if (word.replace(/\s/g, "") !== t("delete_word")) { setErr(t("delete_mismatch")); return; }
    const { error } = await sb.rpc("delete_my_account");
    if (error) throw error;
    setDelOpen(false);
    if (isT) await goOffline().catch(() => {});
    notice(t("delete_done"));
    await signOut();
  });
  const inviteText = t("invite_msg", { c: p.referral_code || "", n: money(reward), u: `${SITE}?ref=${p.referral_code || ""}` });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Head title={p.full_name || ""} sub={t("r_" + p.role)} right={
        <Pressable onPress={changeAvatar} accessibilityLabel="avatar">
          <Avatar p={{ ...p, avatar_url: avatar }} size={60} />
          <View style={st.cam}><Icon name="camera" size={13} color="#fff" /></View>
        </Pressable>
      }>
        <Text style={st.phone}>{p.phone}</Text>
      </Head>
      <View style={{ padding: 16 }}>
        <ErrorNote text={err} />
        {isT && (
          <>
            <View style={st.kpis}>
              <Kpi value={"★ " + numD(Number(p.rating_avg || 0).toFixed(1))} label={t("rating")} style={{ width: undefined, flex: 1 }} />
              <Kpi value={num(p.jobs_count || 0)} label={t("jobs_done_lbl")} style={{ width: undefined, flex: 1 }} />
              <Kpi value={num(p.years_exp || 0)} label={t("years")} style={{ width: undefined, flex: 1 }} />
            </View>
            <Button kind="outline" title={t("view_profile")} onPress={() => router.push({ pathname: "/tech/[id]", params: { id: p.id } })} />
          </>
        )}

        {isC && !FREE() && (
          <>
            <View style={st.credit}>
              <View style={st.rowB}><View><Text style={st.creditL}>{t("credit")}</Text><Text style={st.creditV}>{money(Number(p.credit || 0))}</Text></View><Icon name="gift-outline" size={30} color={C.brandBright} /></View>
              <View style={[st.rowB, { marginTop: 12, gap: 8 }]}>
                <Field value={promo} onChangeText={(v) => setPromo(v.toUpperCase())} placeholder={t("promo_ph")} autoCapitalize="characters" style={{ flex: 1, minWidth: 0, writingDirection: "ltr" }} />
                <View style={{ width: 90 }}><Button kind="brand" title={t("apply")} loading={busy === "promo"} onPress={redeem} /></View>
              </View>
            </View>
            <View style={st.card}>
              <Text style={st.h3}>{t("invite")}</Text>
              <Text style={st.muted}>{t("invite_sub", { n: money(reward) })}</Text>
              <View style={st.code}><Text style={st.muted}>{t("your_code")}</Text><Text style={st.codeV}>{p.referral_code}</Text></View>
              <Button title={t("share")} onPress={() => Share.share({ message: inviteText })} />
            </View>
          </>
        )}

        {isC && (
          <>
            <Text style={st.h2}>{t("my_addresses")}</Text>
            <View style={st.card}>
              {addrs && !addrs.length && <Text style={st.muted}>{t("no_addresses")}</Text>}
              {(addrs || []).map((a, i) => (
                <View key={a.id} style={[st.addr, i > 0 && st.div]}>
                  <View style={st.ic}><Icon name={/عمل|مكتب|work/i.test(a.label || "") ? "briefcase-outline" : "home-outline"} size={18} color={C.ink} /></View>
                  <View style={{ flex: 1 }}><Text style={st.bold}>{a.label || t("address")}</Text><Text style={st.muted}>{a.address}</Text></View>
                  <Pressable hitSlop={8} onPress={() => run("a" + a.id, async () => { const { error } = await sb.from("addresses").delete().eq("id", a.id); if (error) throw error; loadAddrs(); })}>
                    <Icon name="close" size={20} color={C.muted} />
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={st.card}>
          <Label>{t("name")}</Label>
          <Field value={name} onChangeText={setName} />
          {isT && (
            <>
              <Label>{t("area")}</Label><Field value={area} onChangeText={setArea} />
              <Label>{t("years")}</Label><Field value={yrs} onChangeText={(v) => setYrs(v.replace(/[^\d]/g, ""))} keyboardType="number-pad" />
              <Label>{t("bio")}</Label><Field value={bio} onChangeText={setBio} placeholder={t("bio_ph")} multiline style={{ height: 90, paddingTop: 12, textAlignVertical: "top" }} />
            </>
          )}
          <Button kind="outline" title={t("save")} loading={busy === "save"} onPress={save} />
        </View>

        <View style={[st.card, { paddingVertical: 4 }]}>
          <MenuItem icon="help-circle-outline" label={t("help")} onPress={() => router.push("/help")} />
          <MenuItem icon="file-document-outline" label={t("terms_t")} onPress={() => Linking.openURL(`${SITE}/terms.html`)} />
          <MenuItem icon="shield-lock-outline" label={t("privacy_t")} onPress={() => Linking.openURL(`${SITE}/privacy.html`)} />
        </View>
        <View style={[st.card, { paddingVertical: 4 }]}>
          <MenuItem icon="cellphone" label={t("change_phone_acc")} sub={p.phone} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(t("change_phone_msg", { n: p.full_name || "", o: p.phone || "" }))}`)} />
          <MenuItem icon="lock-outline" label={t("cpw")} onPress={() => setSheet("pw")} />
          {p.role === "admin" ? <><MenuItem icon="lock-reset" label={t("rst")} onPress={() => setSheet("rst")} /><MenuItem icon="account-off-outline" label={t("adel")} onPress={() => setSheet("del")} /></> : <MenuItem icon="account-cancel-outline" label={t("blk_list")} onPress={() => setSheet("blk")} />}
          <MenuItem icon="account-remove-outline" label={t("delete_acc")} danger onPress={async () => {
            if (await confirmBox(t("delete_q"), t(isT ? "delete_sub_t" : "delete_sub"), t("delete_ok"), "رجوع", true)) { setWord(""); setDelOpen(true); }
          }} />
        </View>
        <View style={[st.card, st.rowB, { gap: 10 }]}><Icon name="shield-check-outline" size={20} color={C.muted} /><Text style={[st.muted, { flex: 1 }]}>{t("privacy")}</Text></View>
        <Button kind="outline" title={t("logout")} onPress={logout} />
      </View>

      <ChangePassword visible={sheet === "pw"} onClose={() => setSheet(null)} />
      <BlockedList visible={sheet === "blk"} onClose={() => setSheet(null)} />
      <DeleteForUser visible={sheet === "del"} onClose={() => setSheet(null)} />
      <ResetPassword visible={sheet === "rst"} onClose={() => setSheet(null)} />

      <Modal visible={delOpen} transparent animationType="fade" onRequestClose={() => setDelOpen(false)}>
        <View style={st.backdrop}>
          <View style={st.sheet}>
            <Text style={st.h3}>{t("delete_q")}</Text>
            <Text style={[st.muted, { marginTop: 6 }]}>{t("delete_type")}</Text>
            <Field value={word} onChangeText={setWord} autoFocus style={{ marginTop: 12 }} />
            <ErrorNote text={err} />
            <Pressable style={st.delBtn} onPress={deleteAccount} disabled={busy === "del"}><Text style={st.delT}>{t("delete_ok")}</Text></Pressable>
            <Button kind="link" title="رجوع" onPress={() => setDelOpen(false)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  cam: { position: "absolute", bottom: 0, left: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: C.brand, borderWidth: 2, borderColor: C.ink, alignItems: "center", justifyContent: "center" },
  phone: { color: "#9FB0C6", fontSize: 14, marginTop: 6, textAlign: "right", writingDirection: "ltr" },
  kpis: { flexDirection: row, gap: 8 },
  credit: { backgroundColor: C.ink, borderRadius: R.xl, padding: 16, marginTop: 4 },
  creditL: { ...rtl, color: "#9FB0C6", fontSize: 13 },
  creditV: { ...rtl, color: "#fff", fontSize: 26, fontWeight: "900" },
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginTop: 12, borderWidth: 1, borderColor: "#EDF1F5" },
  rowB: { flexDirection: row, alignItems: "center", justifyContent: "space-between" },
  h2: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text, marginTop: 18 },
  h3: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  bold: { ...rtl, fontSize: 14.5, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, lineHeight: 18 },
  code: { flexDirection: row, alignItems: "center", justifyContent: "space-between", backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginTop: 12 },
  codeV: { fontSize: 18, fontWeight: "900", color: C.ink, letterSpacing: 2 },
  addr: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 10 },
  div: { borderTopWidth: 1, borderTopColor: C.line },
  ic: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(11,21,38,.55)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: "#fff", borderRadius: R.xl, padding: 20 },
  delBtn: { height: 52, borderRadius: R.md, backgroundColor: C.danger, alignItems: "center", justifyContent: "center", marginTop: 16 },
  delT: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
