import { useState } from "react";
import { signOut } from "../push";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImageManipulator from "expo-image-manipulator";
import { sb } from "../supabase";
import { CLEANING, CORE, HOME_FIX, store, svcName } from "../data";
import { friendlyError, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Field, Label } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Head } from "../ui/head";
import { pickPhotos } from "../ui/jobbits";

// ID photos go to the private bucket; only admins can open them
async function uploadPrivate(uri: string, tag: string) {
  const small = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1600 } }], { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG });
  const buf = await (await fetch(small.uri)).arrayBuffer();
  const path = `${store.profile!.id}/${Date.now()}_${tag}.jpg`;
  const { error } = await sb.storage.from("private").upload(path, buf, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

export default function TechOnboarding({ onDone }: { onDone: () => void }) {
  const p = store.profile!;
  const [trade, setTrade] = useState<string | null>((p.services || [])[0] || null);
  const [area, setArea] = useState(p.area || "");
  const [yrs, setYrs] = useState(p.years_exp != null ? String(p.years_exp) : "");
  const [front, setFront] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    try {
      if (!trade) throw new Error(t("e_trade"));
      if (!area.trim()) throw new Error(t("e_area"));
      if (!front || !back) throw new Error(t("e_ids"));
      setBusy(true);
      const f = await uploadPrivate(front, "id_front");
      const b = await uploadPrivate(back, "id_back");
      const upd: any = { services: [trade], area: area.trim(), id_front_path: f, id_back_path: b };
      if (yrs !== "") upd.years_exp = Math.max(0, Math.min(60, Number(yrs)));
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(p, upd);
      onDone();
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };

  const Group = ({ title, list }: { title: string; list: string[] }) => (
    <>
      <Text style={st.grp}>{title}</Text>
      <View style={st.grid}>
        {list.map((k) => (
          <Pressable key={k} onPress={() => setTrade(k)} style={[st.tile, trade === k && st.tileOn]}>
            <SvcIcon k={k} size={38} />
            <Text style={[st.tileT, trade === k && { color: C.brandDark }]} numberOfLines={1}>{svcName(k)}</Text>
            {trade === k && <View style={st.check}><Icon name="check" size={12} color="#fff" /></View>}
          </Pressable>
        ))}
      </View>
    </>
  );
  const PhotoTile = ({ label, uri, set }: { label: string; uri: string | null; set: (u: string) => void }) => (
    <Pressable style={[st.up, uri && st.upDone]} onPress={async () => { const [u] = await pickPhotos(1); if (u) set(u); }}>
      {uri ? <Image source={{ uri }} style={st.upImg} /> : <View style={st.upIc}><Icon name="camera" size={22} color={C.muted} /></View>}
      <View style={{ flex: 1 }}><Text style={st.bold}>{label}</Text><Text style={st.muted}>{uri ? t("up_done") : t("up_pick")}</Text></View>
      <Icon name={uri ? "check-circle" : "chevron-left"} size={20} color={uri ? C.brand : "#CBD5E1"} />
    </Pressable>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Head title={t("tech_onb")} sub={t("tech_onb_sub")} />
      <View style={{ padding: 16 }}>
        <View style={st.card}>
          <Text style={st.bold}>{t("your_trade")}</Text>
          <Text style={st.muted}>{t("one_trade_note")}</Text>
          <Group title={t("grp_repairs")} list={CORE} />
          <Group title={t("grp_home_fix")} list={HOME_FIX} />
          <Group title={t("grp_clean")} list={CLEANING} />
          <Label>{t("work_area")}</Label>
          <Field value={area} onChangeText={setArea} placeholder={t("area_ph")} />
          <Label>{t("years")}</Label>
          <Field value={yrs} onChangeText={(v) => setYrs(v.replace(/[^\d]/g, ""))} keyboardType="number-pad" />
          <Label>{t("id_photos")}</Label>
          <PhotoTile label={t("id_front")} uri={front} set={setFront} />
          <PhotoTile label={t("id_back")} uri={back} set={setBack} />
          <View style={st.note}><Icon name="shield-lock-outline" size={18} color={C.muted} /><Text style={[st.muted, { flex: 1 }]}>{t("id_note")}</Text></View>
          <ErrorNote text={err} />
          <Button kind="brand" title={t("submit_review")} loading={busy} onPress={submit} />
        </View>
        <Button kind="link" title={t("logout")} onPress={() => signOut()} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: R.xl, padding: 16, borderWidth: 1, borderColor: "#EDF1F5" },
  bold: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, marginTop: 2, lineHeight: 18 },
  grp: { ...rtl, fontSize: 13, fontWeight: "800", color: C.muted, marginTop: 14, marginBottom: 8 },
  grid: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  tile: { width: "31%", alignItems: "center", gap: 6, paddingVertical: 12, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: "#fff" },
  tileOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  tileT: { fontSize: 13, fontWeight: "700", color: C.text },
  check: { position: "absolute", top: 6, left: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  up: { flexDirection: row, alignItems: "center", gap: 12, padding: 12, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, borderStyle: "dashed", marginTop: 8 },
  upDone: { borderStyle: "solid", borderColor: C.brand, backgroundColor: C.brandSoft },
  upIc: { width: 52, height: 52, borderRadius: 12, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  upImg: { width: 52, height: 52, borderRadius: 12 },
  note: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginTop: 14 },
});
