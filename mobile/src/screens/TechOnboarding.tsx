import { useState } from "react";
import { signOut } from "../push";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImageManipulator from "expo-image-manipulator";
import { sb } from "../supabase";
import { CLEANING, CORE, HOME_FIX, MAX_WORK, MIN_WORK, store, svcName, toggleTrade } from "../data";
import { friendlyError, num, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, ErrorNote, Field, Label } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Head } from "../ui/head";
import { pickPhotos, uploadPhoto } from "../ui/jobbits";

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
  const [trades, setTrades] = useState<string[]>(p.services || []);
  const [works, setWorks] = useState<string[]>([]);
  const [bio, setBio] = useState(p.bio || "");
  // every trade but cleaning shows earlier work before signing up
  const needWork = trades.length > 0 && !trades.includes("cleaning");
  const [area, setArea] = useState(p.area || "");
  const [yrs, setYrs] = useState(p.years_exp != null ? String(p.years_exp) : "");
  const [front, setFront] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    try {
      if (!trades.length) throw new Error(t("e_trade"));
      if (!area.trim()) throw new Error(t("e_area"));
      if (needWork && works.length < MIN_WORK) throw new Error(t("e_work", { n: num(MIN_WORK) }));
      if (!front || !back) throw new Error(t("e_ids"));
      setBusy(true);
      const f = await uploadPrivate(front, "id_front");
      const b = await uploadPrivate(back, "id_back");
      const work_photos: string[] = [];
      if (needWork) for (let i = 0; i < works.length; i++) work_photos.push(await uploadPhoto(works[i], "work" + i));
      const upd: any = { services: trades, work_photos, bio: needWork ? bio.trim() : "", area: area.trim(), id_front_path: f, id_back_path: b };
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
          <Pressable key={k} onPress={() => setTrades((c) => toggleTrade(c, k))} style={[st.tile, trades.includes(k) && st.tileOn]} accessibilityRole="checkbox" accessibilityState={{ checked: trades.includes(k) }}>
            <SvcIcon k={k} size={38} />
            <Text style={[st.tileT, trades.includes(k) && { color: C.brandDark }]} numberOfLines={1}>{svcName(k)}</Text>
            {trades.includes(k) && <View style={st.check}><Icon name="check" size={12} color="#fff" /></View>}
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
          {trades.length === 1 && trades[0] === "plumbing" && (
            <Pressable style={st.addT} onPress={() => setTrades(toggleTrade(trades, "insulation"))}>
              <SvcIcon k="insulation" size={34} />
              <Text style={[st.bold, { flex: 1, fontSize: 14 }]}>{t("add_insul")}</Text>
              <Icon name="plus-circle" size={22} color={C.brand} />
            </Pressable>
          )}
          <Label>{t("work_area")}</Label>
          <Field value={area} onChangeText={setArea} placeholder={t("area_ph")} />
          <Label>{t("years")}</Label>
          <Field value={yrs} onChangeText={(v) => setYrs(v.replace(/[^\d]/g, ""))} keyboardType="number-pad" />
          {needWork && (
            <>
              <Label>{t("work_t")}</Label>
              <Text style={[st.muted, { marginTop: 0, marginBottom: 8 }]}>{t("work_sub", { n: num(MIN_WORK) })}</Text>
              <View style={st.works}>
                {works.map((u) => (
                  <View key={u}>
                    <Image source={{ uri: u }} style={st.work} />
                    <Pressable style={st.workX} hitSlop={8} onPress={() => setWorks((w) => w.filter((x) => x !== u))} accessibilityLabel={t("cancel")}><Icon name="close" size={14} color="#fff" /></Pressable>
                  </View>
                ))}
                {works.length < MAX_WORK && (
                  <Pressable style={[st.work, st.workAdd]} onPress={async () => { const us = await pickPhotos(MAX_WORK - works.length); setErr(null); setWorks((w) => [...new Set([...w, ...us])].slice(0, MAX_WORK)); }}>
                    <Icon name="image-plus" size={24} color={C.brandDark} />
                    <Text style={st.workAddT}>{t("work_add")}</Text>
                  </Pressable>
                )}
              </View>
              <Text style={[st.muted, { marginTop: 6 }, works.length >= MIN_WORK && { color: C.brandDark, fontWeight: "700" }]}>{t("work_count", { a: num(works.length), b: num(MIN_WORK) })}</Text>
              <Label>{t("work_bio")}</Label>
              <Field value={bio} onChangeText={setBio} placeholder={t("work_bio_ph")} multiline maxLength={300} style={{ height: 84, paddingTop: 12, textAlignVertical: "top" }} />
            </>
          )}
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
  addT: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 14 },
  works: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  work: { width: 92, height: 92, borderRadius: 14, backgroundColor: C.bg },
  workAdd: { alignItems: "center", justifyContent: "center", gap: 4, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.brand, backgroundColor: C.brandSoft },
  workAddT: { fontSize: 12, fontWeight: "700", color: C.brandDark },
  workX: { position: "absolute", top: 5, left: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(12,21,38,.75)", alignItems: "center", justifyContent: "center" },
  up: { flexDirection: row, alignItems: "center", gap: 12, padding: 12, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, borderStyle: "dashed", marginTop: 8 },
  upDone: { borderStyle: "solid", borderColor: C.brand, backgroundColor: C.brandSoft },
  upIc: { width: 52, height: 52, borderRadius: 12, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  upImg: { width: 52, height: 52, borderRadius: 12 },
  note: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginTop: 14 },
});
