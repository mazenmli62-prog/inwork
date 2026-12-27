import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { sb } from "../supabase";
import { jobName, profilesMap, qtyText, store } from "../data";
import { money, t, timeAgo } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { partsDue } from "../job";
import { Button } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Avatar } from "../ui/live";
import { StatusBadge } from "../ui/tabs";
import { Head } from "../ui/head";

export default function MyRequests({ goHome }: { goHome: () => void }) {
  const router = useRouter();
  const [list, setList] = useState<any[] | null>(null);
  const [techs, setTechs] = useState<Record<string, any>>({});
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    const { data } = await sb.from("requests").select("*").eq("customer_id", store.profile!.id).order("created_at", { ascending: false }).limit(50);
    setTechs(await profilesMap((data || []).map((r: any) => r.technician_id)));
    setList(data || []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Head title={t("my_requests")} />
      <FlatList
        data={list || []}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={list ? (
          <View style={st.empty}><Icon name="clipboard-text-outline" size={44} color="#CBD5E1" /><Text style={st.emptyT}>{t("no_requests")}</Text><View style={{ alignSelf: "stretch" }}><Button kind="brand" title={t("order_tech")} onPress={goHome} /></View></View>
        ) : undefined}
        renderItem={({ item: r }) => {
          const tp = techs[r.technician_id];
          const price = r.final_price ? Number(r.final_price) - Number(r.credit_used || 0) + partsDue(r) : Number(r.offered_price);
          return (
            <Pressable onPress={() => router.push({ pathname: "/req/[id]", params: { id: r.id } })} style={({ pressed }) => [st.item, pressed && { opacity: 0.9 }]}>
              {tp ? <View><Avatar p={tp} size={46} /><View style={st.svcDot}><SvcIcon k={r.service} size={22} /></View></View> : <SvcIcon k={r.service} size={46} />}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={st.rowB}><Text style={st.title} numberOfLines={1}>{jobName(r)}</Text><StatusBadge status={r.status} /></View>
                {tp && <Text style={st.tech} numberOfLines={1}>{tp.full_name}</Text>}
                <View style={st.rowB}><Text style={st.muted}>{timeAgo(r.created_at)}{qtyText(r) ? " • " + qtyText(r) : ""}</Text><Text style={st.price}>{r.quote_only ? t("q_tag") : money(price)}</Text></View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  item: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: "#EDF1F5" },
  svcDot: { position: "absolute", bottom: -4, left: -4, borderRadius: 8, borderWidth: 2, borderColor: "#fff" },
  rowB: { flexDirection: row, alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { ...rtl, flex: 1, fontSize: 15, fontWeight: "800", color: C.text },
  tech: { ...rtl, fontSize: 13, color: C.text },
  muted: { ...rtl, fontSize: 12.5, color: C.muted, flexShrink: 1 },
  price: { fontSize: 15, fontWeight: "900", color: C.ink },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 60 },
  emptyT: { fontSize: 16, fontWeight: "700", color: C.muted },
});
