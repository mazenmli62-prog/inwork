import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { numD } from "../i18n";
import { C } from "../theme";
import { Icon } from "./svc";

// re-render every second (for countdowns)
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}
export const mmss = (msLeft: number) => {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return numD(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
};

// a slim progress bar that empties as time runs out
export function TimeBar({ deadline, total, color = C.brand }: { deadline: number; total: number; color?: string }) {
  const now = useNow();
  const left = Math.max(0, deadline - now), pct = Math.max(0, Math.min(1, left / total));
  return (
    <View style={s.track}><View style={[s.bar, { width: `${pct * 100}%`, backgroundColor: pct < 0.25 ? C.warn : color }]} /></View>
  );
}
export function TimeLeft({ deadline, style }: { deadline: number; style?: any }) {
  const now = useNow();
  return <Text style={[s.time, style]}>{mmss(deadline - now)}</Text>;
}

export function Avatar({ p, size = 52 }: { p: any; size?: number }) {
  if (p?.avatar_url) return <Image source={{ uri: p.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  const ch = (p?.full_name || "؟").trim().slice(0, 1);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: size * 0.4, fontWeight: "800", color: C.brandDark }}>{ch}</Text>
    </View>
  );
}

export function Stars({ avg, count }: { avg?: number; count?: number }) {
  if (!count) return <Text style={s.new}>فني جديد</Text>;
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 3 }}>
      <Icon name="star" size={15} color="#F5A524" />
      <Text style={s.rate}>{numD(Number(avg || 0).toFixed(1))}</Text>
      <Text style={s.cnt}>({numD(count)})</Text>
    </View>
  );
}

const s = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: "#EDF1F5", overflow: "hidden", marginTop: 12 },
  bar: { height: 4, borderRadius: 2 },
  time: { fontVariant: ["tabular-nums"], fontWeight: "800", color: C.ink },
  rate: { fontSize: 13.5, fontWeight: "800", color: C.text },
  cnt: { fontSize: 12.5, color: C.muted },
  new: { fontSize: 12.5, color: C.brandDark, fontWeight: "700" },
});
