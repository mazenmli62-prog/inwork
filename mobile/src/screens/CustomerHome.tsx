import { useCallback, useMemo, useState } from "react";
import { signOut } from "../push";
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb } from "../supabase";
import { ACTIVE, CORE, HOME_FIX, POPULAR, JobType, jobName, isQuote, fromPrice, jobPrice, searchIssues, store, svcName } from "../data";
import { money, nServices, num, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Wordmark } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";

export default function CustomerHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [active, setActive] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const first = (store.profile?.full_name || "").split(" ")[0];
  const jobs = store.jobTypes.filter((j) => j.active);
  const count = (k: string) => jobs.filter((j) => j.service === k).length;
  const popular = POPULAR.map((n) => jobs.find((j) => j.name_ar === n)).filter(Boolean) as JobType[];
  const found = useMemo(() => (q.trim() ? searchIssues(q) : null), [q]);

  const loadActive = useCallback(async () => {
    if (!store.profile) return;
    const { data } = await sb.from("requests").select("*").eq("customer_id", store.profile.id).order("created_at", { ascending: false }).limit(20);
    setActive((data || []).filter((r: any) => ACTIVE.includes(r.status)).slice(0, 3));
  }, []);
  useFocusEffect(useCallback(() => { loadActive(); }, [loadActive]));

  const openSvc = (k: string) => router.push({ pathname: "/new/[service]", params: { service: k } });
  const openJob = (j: JobType) => router.push({ pathname: "/new/[service]", params: { service: j.service, job: String(j.id) } });
  const account = () => {
    const out = () => signOut();
    if (Platform.OS === "web") { out(); return; }
    Alert.alert(store.profile?.full_name || "", store.profile?.phone || "", [
      { text: t("cancel"), style: "cancel" },
      { text: t("logout"), style: "destructive", onPress: out },
    ]);
  };

  const quoteOf = (k: string) => jobs.find((j) => j.service === k && isQuote(j));
  const Tile = ({ k, small }: { k: string; small?: boolean }) => (
    <Pressable onPress={() => openSvc(k)} style={({ pressed }) => [st.tile, small && st.tileSm, pressed && { transform: [{ scale: 0.97 }] }]}>
      <SvcIcon k={k} size={small ? 38 : 46} />
      <Text style={st.tileName} numberOfLines={1}>{svcName(k)}</Text>
      {!small && <Text style={st.tileSub}>{quoteOf(k) ? t("q_tile") : nServices(count(k))}</Text>}
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadActive(); setRefreshing(false); }} />}
    >
      <View style={[st.top, { paddingTop: insets.top + 14 }]}>
        <View style={st.topRow}>
          <Wordmark light size={22} />
          <Pressable onPress={account} style={st.avatar} hitSlop={8} accessibilityLabel={t("logout")}>
            <Text style={st.avatarText}>{(first || "؟").slice(0, 1)}</Text>
          </Pressable>
        </View>
        <Text style={st.hello}>{t("hello_n", { n: first })}</Text>
        <Text style={st.h1}>{t("what_broke")}</Text>
        <View style={st.search}>
          <Icon name="magnify" size={22} color={C.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t("search_ph")}
            placeholderTextColor="#94A3B8"
            style={st.searchInput}
            returnKeyType="search"
          />
          {!!q && <Pressable onPress={() => setQ("")} hitSlop={8}><Icon name="close" size={20} color={C.muted} /></Pressable>}
        </View>
      </View>

      <View style={st.body}>
        {found ? (
          <>
            {found.jobs.length > 0 && (
              <View style={st.listCard}>
                {found.jobs.map((j, i) => (
                  <Pressable key={j.id} onPress={() => openJob(j)} style={[st.listRow, i > 0 && st.listDiv]}>
                    <SvcIcon k={j.service} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={st.rowTitle}>{j.name_ar}</Text>
                      <Text style={st.rowSub}>{svcName(j.service)} • {jobPrice(j)}</Text>
                    </View>
                    <Icon name="chevron-left" size={22} color="#94A3B8" />
                  </Pressable>
                ))}
              </View>
            )}
            {found.jobs.length === 0 && (
              <View style={st.empty}>
                <Text style={st.emptyTitle}>{t("q_none")}</Text>
                <Text style={st.rowSub}>{t("q_none_sub")}</Text>
              </View>
            )}
            <Text style={st.sec}>{t("or_pick_trade")}</Text>
            <View style={st.chips}>
              {(found.svcs.length ? found.svcs : CORE).map((k) => (
                <Pressable key={k} onPress={() => openSvc(k)} style={st.svcChip}><Text style={st.svcChipText}>{svcName(k)}</Text></Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            {active.map((r) => (
              <Pressable key={r.id} onPress={() => router.push({ pathname: "/req/[id]", params: { id: r.id } })} style={st.activeCard}>
                <SvcIcon k={r.service} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={st.rowTitle}>{jobName(r)}</Text>
                  <View style={st.statusRow}>
                    {r.status === "open" && <View style={st.pulse} />}
                    <Text style={st.status}>{t("st_" + r.status)}</Text>
                  </View>
                </View>
                <Icon name="chevron-left" size={22} color="#94A3B8" />
              </Pressable>
            ))}

            <Text style={st.sec}>{t("grp_repairs")}</Text>
            <View style={st.grid}>{CORE.map((k) => <Tile key={k} k={k} />)}</View>

            {count("cleaning") > 0 && (
              <>
                <Text style={st.sec}>{t("grp_clean")}</Text>
                <Pressable onPress={() => openSvc("cleaning")} style={({ pressed }) => [st.wide, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
                  <SvcIcon k="cleaning" size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.wideT}>{t("clean_t")}</Text>
                    <Text style={st.rowSub}>{t("from_price", { p: money(Math.min(...jobs.filter((j) => j.service === "cleaning" && !isQuote(j)).map(fromPrice))) })}</Text>
                  </View>
                  <Icon name="chevron-left" size={22} color="#94A3B8" />
                </Pressable>
              </>
            )}

            <Text style={st.sec}>{t("grp_home_fix")}</Text>
            <View style={st.grid}>{HOME_FIX.map((k) => <Tile key={k} k={k} small />)}</View>

            {popular.length > 0 && (
              <>
                <View style={st.secRow}><Text style={[st.sec, { marginTop: 0 }]}>{t("popular")}</Text><Text style={st.secHint}>{t("one_tap")}</Text></View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.popRow} style={{ transform: [{ scaleX: -1 }] }}>
                  {popular.map((j) => (
                    <Pressable key={j.id} onPress={() => openJob(j)} style={[st.pop, { transform: [{ scaleX: -1 }] }]}>
                      <SvcIcon k={j.service} size={36} />
                      <Text style={st.popName} numberOfLines={2}>{j.name_ar}</Text>
                      <Text style={st.popPrice}>{jobPrice(j)}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}

            <View style={st.how}>
              {[["how1", "magnify"], ["how2", "account-group-outline"], ["how3", "shield-check"]].map(([k], i) => (
                <View key={k} style={st.howStep}>
                  <View style={st.howN}><Text style={st.howNText}>{num(i + 1)}</Text></View>
                  <Text style={st.howT}>{t(k + "_t")}</Text>
                  <Text style={st.howS}>{t(k + "_s")}</Text>
                </View>
              ))}
            </View>
            <View style={st.trust}>
              {["below_market", "guarantee", "pay_after"].map((k) => (
                <View key={k} style={st.trustItem}>
                  <Icon name="check-circle" size={15} color={C.brand} />
                  <Text style={st.trustText}>{t(k)}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 20, paddingBottom: 30, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  topRow: { flexDirection: row, alignItems: "center", justifyContent: "space-between" },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,.12)", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  hello: { ...rtl, color: "#9FB0C6", fontSize: 15, marginTop: 22 },
  h1: { ...rtl, color: "#fff", fontSize: 25, fontWeight: "800", marginTop: 4, lineHeight: 36 },
  search: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: "#fff", borderRadius: R.md, paddingHorizontal: 14, height: 54, marginTop: 18 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, color: C.text, writingDirection: "rtl", textAlign: "right", height: "100%" },
  body: { paddingHorizontal: 16, paddingTop: 6 },
  sec: { ...rtl, fontSize: 17, fontWeight: "800", color: C.text, marginTop: 22, marginBottom: 12 },
  secRow: { flexDirection: row, alignItems: "baseline", justifyContent: "space-between", marginTop: 22, marginBottom: 12 },
  secHint: { color: C.muted, fontSize: 12 },
  grid: { flexDirection: row, flexWrap: "wrap", gap: 10 },
  wide: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5", marginHorizontal: 0 },
  wideT: { ...rtl, fontSize: 16, fontWeight: "800", color: C.ink },
  tile: { width: "31%", backgroundColor: "#fff", borderRadius: R.lg, paddingVertical: 16, paddingHorizontal: 8, alignItems: "center", gap: 8, borderWidth: 1, borderColor: "#EDF1F5" },
  tileSm: { paddingVertical: 12 },
  tileName: { fontSize: 14, fontWeight: "700", color: C.text, textAlign: "center" },
  tileSub: { fontSize: 12, color: C.muted, marginTop: -4 },
  popRow: { gap: 10, paddingVertical: 2 },
  pop: { width: 150, backgroundColor: "#fff", borderRadius: R.md, padding: 12, gap: 6, borderWidth: 1, borderColor: "#EDF1F5", alignItems: "flex-end" },
  popName: { ...rtl, fontSize: 14, fontWeight: "700", color: C.text, minHeight: 40, alignSelf: "stretch" },
  popPrice: { ...rtl, fontSize: 12, color: C.brandDark, fontWeight: "700", alignSelf: "stretch" },
  activeCard: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, marginTop: 12, borderWidth: 1.5, borderColor: C.brandSoft },
  statusRow: { flexDirection: row, alignItems: "center", gap: 6, marginTop: 4 },
  status: { ...rtl, fontSize: 13, color: C.brandDark, fontWeight: "700" },
  pulse: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.brand },
  listCard: { backgroundColor: "#fff", borderRadius: R.lg, marginTop: 14, overflow: "hidden" },
  listRow: { flexDirection: row, alignItems: "center", gap: 12, padding: 14 },
  listDiv: { borderTopWidth: 1, borderTopColor: C.line },
  rowTitle: { ...rtl, fontSize: 15, fontWeight: "700", color: C.text },
  rowSub: { ...rtl, fontSize: 13, color: C.muted, marginTop: 3 },
  empty: { backgroundColor: "#fff", borderRadius: R.lg, padding: 20, marginTop: 14, alignItems: "center" },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: C.text, writingDirection: "rtl" },
  chips: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  svcChip: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: C.line },
  svcChipText: { fontSize: 14, fontWeight: "600", color: C.text },
  how: { flexDirection: row, gap: 8, marginTop: 26, backgroundColor: "#fff", borderRadius: R.lg, padding: 14 },
  howStep: { flex: 1, alignItems: "center", gap: 4 },
  howN: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  howNText: { color: C.brandDark, fontWeight: "800" },
  howT: { fontSize: 13, fontWeight: "800", color: C.text, textAlign: "center" },
  howS: { fontSize: 11.5, color: C.muted, textAlign: "center", lineHeight: 16 },
  trust: { flexDirection: row, flexWrap: "wrap", justifyContent: "center", gap: 14, marginTop: 16 },
  trustItem: { flexDirection: row, alignItems: "center", gap: 4 },
  trustText: { fontSize: 12.5, color: C.muted, fontWeight: "600" },
});
