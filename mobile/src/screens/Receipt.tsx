import { useEffect, useState } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { sb } from "../supabase";
import { jobName, profilesMap, qtyText, store, svcName } from "../data";
import { fmtDate, money, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { guaranteeEnd, partsDue } from "../job";
import { Button, Wordmark } from "../ui/kit";
import { Icon } from "../ui/svc";
import { Head } from "../ui/head";
import { Loading } from "../ui/jobbits";

export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [r, setR] = useState<any>(null);
  const [pm, setPm] = useState<Record<string, any>>({});
  useEffect(() => {
    sb.from("requests").select("*").eq("id", id).single().then(async ({ data }) => {
      if (!data) return;
      setPm(await profilesMap([data.customer_id, data.technician_id])); setR(data);
    });
  }, [id]);
  if (!r) return <Loading />;
  const tp = pm[r.technician_id] || {}, cp = pm[r.customer_id] || (r.customer_id === store.profile!.id ? store.profile : {});
  const no = String(r.id).split("-")[0].toUpperCase();
  const saved = Math.max(0, Number(r.market_price || 0) - Number(r.final_price || 0));
  const cash = Number(r.final_price || 0) - Number(r.credit_used || 0) + partsDue(r);
  const gEnd = guaranteeEnd(r);
  const Line = ({ k, v, tone, big, strike }: { k: string; v: string; tone?: string; big?: boolean; strike?: boolean }) => (
    <View style={st.line}><Text style={[st.k, big && st.bigK]}>{k}</Text><Text style={[st.v, big && st.bigV, tone ? { color: tone } : null, strike && { textDecorationLine: "line-through", color: C.muted }]}>{v}</Text></View>
  );
  const share = () => Share.share({
    message: `inwork — ${t("receipt_t")} #${no}\n${jobName(r)}${qtyText(r) ? " (" + qtyText(r) + ")" : ""}\n${t("technician")}: ${tp.full_name || ""}\n${t("labour")}: ${money(r.final_price)}\n${saved ? t("you_saved") + ": " + money(saved) + "\n" : ""}${t("pay_cash")}: ${money(cash)}\n${gEnd ? t("guarantee_until", { d: fmtDate(gEnd) }) : ""}`,
  });
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Head title={t("receipt_t")} back />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={st.paper}>
          <View style={{ alignItems: "center" }}>
            <Wordmark size={22} />
            <View style={st.ok}><Icon name="check-bold" size={26} color="#fff" /></View>
            <Text style={st.total}>{money(cash)}</Text>
            <Text style={st.paid}>{t("you_paid")}</Text>
            <Text style={st.sub}>{jobName(r)}{qtyText(r) ? " • " + qtyText(r) : ""}</Text>
          </View>
          <View style={st.cut} />
          <Line k={t("receipt_no")} v={"#" + no} />
          <Line k={t("date")} v={fmtDate(r.done_at || r.created_at)} />
          <Line k={t("technician")} v={tp.full_name || ""} />
          <Line k={t("the_customer")} v={cp.full_name || ""} />
          <Line k={svcName(r.service)} v={jobName(r)} />
          {!!qtyText(r) && <Line k={t("qty")} v={qtyText(r)} />}
          <View style={st.sep} />
          {!!r.market_price && <Line k={t("market_ref")} v={money(r.market_price)} strike />}
          <Line k={t("labour")} v={money(r.final_price)} />
          {saved > 0 && <Line k={t("you_saved")} v={money(saved)} tone={C.brandDark} />}
          {partsDue(r) > 0 && <Line k={t("parts_line")} v={money(partsDue(r))} />}
          {Number(r.credit_used) > 0 && <Line k={t("credit_used")} v={"− " + money(r.credit_used)} tone={C.brandDark} />}
          <View style={st.sep} />
          <Line k={t("pay_cash")} v={money(cash)} big />
          {gEnd && <View style={st.g}><Icon name="shield-check" size={16} color={C.brandDark} /><Text style={st.gT}>{t("guarantee_until", { d: fmtDate(gEnd) })}</Text></View>}
          {r.parts_mode === "self" ? <Text style={st.note}>{t("receipt_note_self")}</Text> : r.parts_mode === "tech" ? <Text style={st.note}>{t("receipt_note_tech")}</Text> : null}
        </View>
        <Button title={t("share")} onPress={share} />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  paper: { backgroundColor: "#fff", borderRadius: R.xl, padding: 20, borderWidth: 1, borderColor: "#EDF1F5" },
  ok: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", marginTop: 16 },
  total: { fontSize: 34, fontWeight: "900", color: C.ink, marginTop: 10 },
  paid: { fontSize: 13, color: C.muted },
  sub: { fontSize: 14, color: C.text, marginTop: 6, textAlign: "center" },
  cut: { borderTopWidth: 2, borderStyle: "dashed", borderColor: C.line, marginVertical: 18 },
  line: { flexDirection: row, justifyContent: "space-between", alignItems: "center", paddingVertical: 7, gap: 12 },
  k: { ...rtl, fontSize: 13.5, color: C.muted },
  v: { fontSize: 14, fontWeight: "800", color: C.text, flexShrink: 1, textAlign: "left" },
  bigK: { fontSize: 15, color: C.text, fontWeight: "800" },
  bigV: { fontSize: 20, fontWeight: "900", color: C.ink },
  sep: { height: 1, backgroundColor: C.line, marginVertical: 8 },
  g: { flexDirection: row, alignItems: "center", gap: 6, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 10, marginTop: 10 },
  gT: { ...rtl, flex: 1, fontSize: 13, fontWeight: "700", color: C.brandDark },
  note: { ...rtl, fontSize: 12, color: C.muted, marginTop: 10, lineHeight: 18 },
});
