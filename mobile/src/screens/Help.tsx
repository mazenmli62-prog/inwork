import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { SUPPORT_WA } from "../config";
import { Icon } from "../ui/svc";
import { Head } from "../ui/head";
import { ReportSheet } from "../ui/jobbits";
import { notice } from "../ui/confirm";
import { sb } from "../supabase";
import { store } from "../data";

export const SITE = "https://inwork.vercel.app";
export function MenuItem({ icon, label, sub, onPress, danger }: { icon: any; label: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.item, pressed && { backgroundColor: C.bg }]}>
      <View style={[st.ic, danger && { backgroundColor: C.dangerSoft }]}><Icon name={icon} size={19} color={danger ? C.danger : C.ink} /></View>
      <View style={{ flex: 1 }}><Text style={[st.label, danger && { color: C.danger }]}>{label}</Text>{!!sub && <Text style={st.sub}>{sub}</Text>}</View>
      <Icon name="chevron-left" size={20} color="#CBD5E1" />
    </Pressable>
  );
}

export default function Help() {
  const [open, setOpen] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Head title={t("help_t")} back />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={st.hero}>
          <View style={st.badge}><Icon name="shield-check" size={30} color="#fff" /></View>
          <Text style={st.heroT}>{t("guarantee")}</Text>
          <Text style={st.heroS}>{t("guarantee_sub")}</Text>
        </View>
        <Text style={st.h2}>{t("faq")}</Text>
        <View style={st.card}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable key={i} onPress={() => setOpen(open === i ? null : i)} style={[st.faq, i > 1 && st.div]}>
              <View style={st.faqHead}><Text style={st.q}>{t(`faq${i}_q`)}</Text><Icon name={open === i ? "chevron-up" : "chevron-down"} size={20} color={C.muted} /></View>
              {open === i && <Text style={st.a}>{t(`faq${i}_a`)}</Text>}
            </Pressable>
          ))}
        </View>
        <View style={[st.card, { marginTop: 14, paddingVertical: 4 }]}>
          <MenuItem icon="whatsapp" label={t("contact_support")} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WA}`)} />
          <MenuItem icon="flag-outline" label={t("report_issue")} onPress={() => setSheet(true)} />
          <MenuItem icon="file-document-outline" label={t("terms_t")} onPress={() => Linking.openURL(`${SITE}/terms.html`)} />
          <MenuItem icon="shield-lock-outline" label={t("privacy_t")} onPress={() => Linking.openURL(`${SITE}/privacy.html`)} />
        </View>
      </ScrollView>
      <ReportSheet visible={sheet} title={t("problem_q")} hint={t("problem_ph")} onClose={() => setSheet(false)}
        onSend={async (body, photos) => {
          const { error } = await sb.from("reports").insert({ reporter_id: store.profile!.id, body, kind: "support", photos });
          if (error) throw error;
          notice(t("problem_sent"));
        }} />
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.ink, borderRadius: R.xl, padding: 22, alignItems: "center" },
  badge: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  heroT: { color: "#fff", fontSize: 20, fontWeight: "800", marginTop: 12 },
  heroS: { color: "#B6C2D3", fontSize: 14, textAlign: "center", marginTop: 6, lineHeight: 22, writingDirection: "rtl" },
  h2: { ...rtl, fontSize: 18, fontWeight: "800", color: C.text, marginTop: 20, marginBottom: 10 },
  card: { backgroundColor: "#fff", borderRadius: R.lg, paddingHorizontal: 14, borderWidth: 1, borderColor: "#EDF1F5" },
  faq: { paddingVertical: 14 },
  div: { borderTopWidth: 1, borderTopColor: C.line },
  faqHead: { flexDirection: row, alignItems: "center", gap: 10 },
  q: { ...rtl, flex: 1, fontSize: 14.5, fontWeight: "700", color: C.text },
  a: { ...rtl, fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 22 },
  item: { flexDirection: row, alignItems: "center", gap: 12, paddingVertical: 12 },
  ic: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  label: { ...rtl, fontSize: 15, fontWeight: "700", color: C.text },
  sub: { ...rtl, fontSize: 12, color: C.muted, marginTop: 2 },
});
