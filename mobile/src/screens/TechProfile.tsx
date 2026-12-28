import { useEffect, useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { sb } from "../supabase";
import { profilesMap, store, svcName } from "../data";
import { fmtDate, num, numD, t, timeAgo } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button } from "../ui/kit";
import { Icon } from "../ui/svc";
import { Avatar } from "../ui/live";
import { Head } from "../ui/head";
import { Loading } from "../ui/jobbits";
import { Kpi } from "../ui/tabs";

export default function TechProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [tp, setTp] = useState<any>(null);
  const [rts, setRts] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([profilesMap([id]), sb.from("ratings").select("stars,comment,created_at").eq("technician_id", id).order("created_at", { ascending: false }).limit(30)])
      .then(([pm, { data }]) => { setTp(pm[id] || {}); setRts(data || []); });
  }, [id]);
  if (!tp) return <Loading />;
  const total = rts.length || 1;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Head title={tp.full_name || ""} back sub={tp.area || undefined} right={<Avatar p={tp} size={52} />} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={st.tags}>
          {tp.status === "approved" && <View style={st.tag}><Icon name="check-decagram" size={14} color={C.brandDark} /><Text style={st.tagT}>{t("verified")}</Text></View>}
          {!(tp.services || []).includes("cleaning") && <View style={st.tag}><Icon name="shield-check" size={14} color={C.brandDark} /><Text style={st.tagT}>{t("guarantee")}</Text></View>}
        </View>
        <View style={st.kpis}>
          <Kpi value={"★ " + numD(Number(tp.rating_avg || 0).toFixed(1))} label={t("rating")} style={{ width: undefined, flex: 1 }} />
          <Kpi value={num(tp.jobs_count || 0)} label={t("jobs_done_lbl")} style={{ width: undefined, flex: 1 }} />
          <Kpi value={num(tp.years_exp || 0)} label={t("years")} style={{ width: undefined, flex: 1 }} />
        </View>
        {!!tp.bio && <View style={st.card}><Text style={st.body}>{tp.bio}</Text></View>}
        <View style={st.card}>
          <Text style={st.muted}>{t("services_lbl")}</Text>
          <View style={[st.tags, { marginTop: 8 }]}>{(tp.services || []).map((k: string) => <View key={k} style={st.tag}><Text style={st.tagT}>{svcName(k)}</Text></View>)}</View>
          {!!tp.created_at && <Text style={[st.muted, { marginTop: 10 }]}>{t("member_since", { d: fmtDate(tp.created_at) })}</Text>}
        </View>
        {(tp.work_photos || []).length > 0 && (
          <>
            <Text style={st.h2}>{t("work_t")}</Text>
            <View style={[st.tags, { marginTop: 10 }]}>
              {tp.work_photos.map((u: string) => <Pressable key={u} onPress={() => Linking.openURL(u)} style={st.work} accessibilityRole="imagebutton"><Image source={{ uri: u }} style={st.workI} /></Pressable>)}
            </View>
          </>
        )}
        <Text style={st.h2}>{t("reviews")}</Text>
        {rts.length ? (
          <>
            <View style={st.card}>
              {[5, 4, 3, 2, 1].map((s) => { const n = rts.filter((r) => r.stars === s).length; return (
                <View key={s} style={st.dist}><Text style={st.distL}>{numD(s)} ★</Text><View style={st.bar}><View style={[st.fill, { width: `${(n / total) * 100}%` }]} /></View><Text style={st.muted}>{num(n)}</Text></View>
              ); })}
            </View>
            {rts.filter((r) => r.comment).map((r, i) => (
              <View key={i} style={st.card}>
                <View style={st.rowB}><Text style={{ color: "#F5A524", fontSize: 15 }}>{"★".repeat(r.stars)}<Text style={{ color: "#E2E8F0" }}>{"★".repeat(5 - r.stars)}</Text></Text><Text style={st.muted}>{timeAgo(r.created_at)}</Text></View>
                <Text style={[st.body, { marginTop: 6 }]}>{r.comment}</Text>
              </View>
            ))}
          </>
        ) : <View style={st.card}><Text style={st.muted}>{t("no_reviews")}</Text></View>}
        {store.profile?.role === "customer" && (tp.services || []).map((k: string) => (
          <Button key={k} kind="brand" title={`${t("rebook")} — ${svcName(k)}`} onPress={() => router.push({ pathname: "/new/[service]", params: { service: k, tech: tp.id } })} />
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  tags: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  tag: { flexDirection: row, alignItems: "center", gap: 4, backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  tagT: { fontSize: 12.5, fontWeight: "700", color: C.brandDark },
  kpis: { flexDirection: row, gap: 8, marginTop: 14 },
  card: { backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginTop: 10, borderWidth: 1, borderColor: "#EDF1F5" },
  work: { width: "31.5%", aspectRatio: 1 },
  workI: { width: "100%", height: "100%", borderRadius: 14, backgroundColor: "#E8EDF2" },
  body: { ...rtl, fontSize: 14.5, color: C.text, lineHeight: 22 },
  muted: { ...rtl, fontSize: 12.5, color: C.muted },
  h2: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text, marginTop: 20 },
  dist: { flexDirection: row, alignItems: "center", gap: 8, paddingVertical: 4 },
  distL: { width: 36, fontSize: 13, color: C.text, textAlign: "right" },
  bar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.bg, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: "#F5A524", alignSelf: "flex-end" },
  rowB: { flexDirection: row, justifyContent: "space-between", alignItems: "center" },
});
