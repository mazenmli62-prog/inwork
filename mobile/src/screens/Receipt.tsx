import { useEffect, useState } from "react";
import { Platform, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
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
  const [busy, setBusy] = useState(false);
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
  // the receipt is shared as a PDF file (WhatsApp, mail, ...); plain text only if PDF sharing is unavailable
  const share = async () => {
    setBusy(true);
    try {
      const esc = (x: any) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
      const rowH = (k: string, v: string, cls = "") => `<tr class="${cls}"><td class="k">${esc(k)}</td><td class="v">${esc(v)}</td></tr>`;
      const rows = [
        rowH(t("receipt_no"), "#" + no), rowH(t("date"), fmtDate(r.done_at || r.created_at)), rowH(t("technician"), tp.full_name || ""),
        rowH(t("the_customer"), cp.full_name || ""), rowH(svcName(r.service), jobName(r)), qtyText(r) ? rowH(t("qty"), qtyText(r)) : "",
      ].join("");
      const money2 = [
        r.market_price ? rowH(t("market_ref"), money(r.market_price), "strike") : "", rowH(t(r.quote_only ? "q_fee" : "labour"), money(r.final_price)),
        saved > 0 ? rowH(t("you_saved"), money(saved), "green") : "", partsDue(r) > 0 ? rowH(t("parts_line"), money(partsDue(r))) : "",
        Number(r.credit_used) > 0 ? rowH(t("credit_used"), "− " + money(r.credit_used), "green") : "",
      ].join("");
      const note = r.parts_mode === "self" ? t("receipt_note_self") : r.parts_mode === "tech" ? t("receipt_note_tech") : "";
      const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"/><style>
        @page { margin: 22px; }
        body { font-family: -apple-system, "Segoe UI", "Noto Naskh Arabic", "Noto Sans Arabic", Tahoma, sans-serif; color: #0B1526; margin: 0; }
        .paper { border: 1px solid #E6EBF1; border-radius: 18px; padding: 20px 24px; }
        .brand { text-align: center; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; direction: ltr; }
        .brand b { color: #0EA371; }
        .tick { width: 52px; height: 52px; border-radius: 26px; background: #0EA371; color: #fff; font-size: 30px; line-height: 52px; text-align: center; margin: 14px auto 6px; }
        .total { text-align: center; font-size: 34px; font-weight: 900; margin: 6px 0 0; }
        .muted { color: #6B7A90; } .center { text-align: center; }
        .title { text-align: center; font-size: 14px; margin-top: 6px; }
        .cut { border-top: 2px dashed #E2E8F0; margin: 18px 0 8px; }
        table { width: 100%; border-collapse: collapse; }
        td { padding: 5px 0; font-size: 13px; } td.k { color: #6B7A90; } td.v { text-align: left; font-weight: 800; }
        tr.strike td.v { text-decoration: line-through; color: #94A3B8; font-weight: 600; } tr.green td.v { color: #0A7C55; }
        .sep { border-top: 1px solid #EDF1F5; margin: 6px 0; }
        .pay td { font-size: 18px; font-weight: 900; color: #0B1526; padding-top: 10px; }
        .g { background: #E7F7EF; color: #0A7C55; border-radius: 12px; padding: 10px 14px; text-align: center; font-weight: 800; font-size: 13px; margin-top: 14px; }
        .note { font-size: 11.5px; color: #6B7A90; margin-top: 10px; text-align: center; }
        .foot { text-align: center; font-size: 10.5px; color: #94A3B8; margin-top: 16px; direction: ltr; }
      </style></head><body><div class="paper">
        <div class="brand">in<b>work</b></div>
        <div class="tick">✓</div>
        <div class="total">${esc(money(cash))}</div>
        <div class="center muted">${esc(t("you_paid"))}</div>
        <div class="title">${esc(jobName(r))}${qtyText(r) ? " — " + esc(qtyText(r)) : ""}</div>
        <div class="cut"></div>
        <table>${rows}</table><div class="sep"></div><table>${money2}</table><div class="sep"></div>
        <table class="pay"><tr><td>${esc(t("pay_cash"))}</td><td style="text-align:left">${esc(money(cash))}</td></tr></table>
        ${gEnd ? `<div class="g">${esc(t("guarantee_until", { d: fmtDate(gEnd) }))}</div>` : ""}
        ${note ? `<div class="note">${esc(note)}</div>` : ""}
        <div class="foot">inwork.vercel.app</div>
      </div></body></html>`;
      const { uri } = await Print.printToFileAsync({ html, width: 420, height: 760 });
      let out = uri;
      try {
        const dest = new File(Paths.cache, `inwork-receipt-${no}.pdf`);
        if (dest.exists) dest.delete();
        await new File(uri).move(dest);
        out = dest.uri;
      } catch {}
      if (Platform.OS !== "web" && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(out, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: `${t("receipt_t")} #${no}` });
      } else {
        await Share.share({ message: `inwork — ${t("receipt_t")} #${no} • ${jobName(r)} • ${t("pay_cash")}: ${money(cash)}` });
      }
    } catch {
      // last resort: text
      await Share.share({ message: `inwork — ${t("receipt_t")} #${no}\n${jobName(r)}\n${t("pay_cash")}: ${money(cash)}` }).catch(() => {});
    } finally { setBusy(false); }
  };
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
          <Line k={t(r.quote_only ? "q_fee" : "labour")} v={money(r.final_price)} />
          {saved > 0 && <Line k={t("you_saved")} v={money(saved)} tone={C.brandDark} />}
          {partsDue(r) > 0 && <Line k={t("parts_line")} v={money(partsDue(r))} />}
          {Number(r.credit_used) > 0 && <Line k={t("credit_used")} v={"− " + money(r.credit_used)} tone={C.brandDark} />}
          <View style={st.sep} />
          <Line k={t("pay_cash")} v={money(cash)} big />
          {gEnd && <View style={st.g}><Icon name="shield-check" size={16} color={C.brandDark} /><Text style={st.gT}>{t("guarantee_until", { d: fmtDate(gEnd) })}</Text></View>}
          {r.parts_mode === "self" ? <Text style={st.note}>{t("receipt_note_self")}</Text> : r.parts_mode === "tech" ? <Text style={st.note}>{t("receipt_note_tech")}</Text> : null}
        </View>
        <Button title={t("share_pdf")} loading={busy} onPress={share} />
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
