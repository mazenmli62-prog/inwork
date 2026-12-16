import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, row } from "../theme";
import { Icon } from "./svc";
import { t } from "../i18n";

export type Tab = { key: string; icon: any; label: string };
export function TabBar({ tabs, value, onChange }: { tabs: Tab[]; value: string; onChange: (k: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {tabs.map((tb) => {
        const on = tb.key === value;
        return (
          <Pressable key={tb.key} style={s.item} onPress={() => onChange(tb.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <View style={[s.pill, on && s.pillOn]}><Icon name={tb.icon} size={23} color={on ? C.brandDark : "#94A3B8"} /></View>
            <Text style={[s.label, on && s.labelOn]} numberOfLines={1}>{tb.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// status badge colours, same meaning as the web app
const TONE: Record<string, [string, string]> = {
  open: ["#E7F6EF", "#0A7F58"], assigned: ["#EAF1FE", "#2563EB"], on_the_way: ["#EAF1FE", "#2563EB"], arrived: ["#EAF1FE", "#2563EB"],
  working: ["#FFFBEB", "#B45309"], review: ["#FFFBEB", "#B45309"], done: ["#E7F6EF", "#0A7F58"], cancelled: ["#F1F3F6", "#64748B"],
};
export function StatusBadge({ status }: { status: string }) {
  const [bg, fg] = TONE[status] || TONE.cancelled;
  return <View style={[s.badge, { backgroundColor: bg }]}><Text style={[s.badgeT, { color: fg }]}>{t("st_" + status)}</Text></View>;
}

export function Kpi({ value, label, tone, style }: { value: string; label: string; tone?: string; style?: any }) {
  return (
    <View style={[s.kpi, style]}>
      <Text style={[s.kpiV, tone ? { color: tone } : null]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={s.kpiL} numberOfLines={2}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: row, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  item: { flex: 1, alignItems: "center", gap: 3 },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  pillOn: { backgroundColor: C.brandSoft },
  label: { fontSize: 11.5, color: "#94A3B8", fontWeight: "600" },
  labelOn: { color: C.brandDark, fontWeight: "800" },
  badge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  badgeT: { fontSize: 11.5, fontWeight: "800" },
  kpi: { width: "48%", flexGrow: 1, backgroundColor: "#fff", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#EDF1F5" },
  kpiV: { fontSize: 20, fontWeight: "900", color: C.ink, textAlign: "right" },
  kpiL: { fontSize: 12, color: C.muted, marginTop: 4, textAlign: "right", writingDirection: "rtl" },
});
