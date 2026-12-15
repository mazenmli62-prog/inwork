import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from "react-native";
import { C, R, rtl, row } from "../theme";

export function Wordmark({ light = false, size = 24 }: { light?: boolean; size?: number }) {
  return (
    <Text style={{ fontSize: size, fontWeight: "800", letterSpacing: -0.5, color: light ? "#fff" : C.ink, writingDirection: "ltr" }}>
      in<Text style={{ color: light ? C.brandBright : C.brand }}>work</Text>
    </Text>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor="#94A3B8" {...props} style={[s.input, props.style]} />;
}

export function Button({ title, onPress, loading, kind = "dark", disabled }: {
  title: string; onPress: () => void; loading?: boolean; kind?: "dark" | "brand" | "link" | "outline"; disabled?: boolean;
}) {
  const st = kind === "brand" ? s.btnBrand : kind === "link" ? s.btnLink : kind === "outline" ? s.btnOutline : s.btnDark;
  const tc = kind === "link" ? C.brandDark : kind === "outline" ? C.text : "#fff";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [s.btn, st, (pressed || disabled) && { opacity: 0.85 }]}
    >
      {loading ? <ActivityIndicator color={tc} /> : <Text style={[s.btnText, { color: tc }]}>{title}</Text>}
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <View style={s.seg}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, on && s.segOn]} accessibilityState={{ selected: on }}>
            <Text style={[s.segText, on && s.segTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ErrorNote({ text }: { text?: string | null }) {
  if (!text) return null;
  return <Text style={s.err}>{text}</Text>;
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.xl, padding: 22, shadowColor: "#0B1526", shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  label: { ...rtl, fontSize: 14, fontWeight: "600", color: C.text, marginBottom: 8, marginTop: 14 },
  input: { ...rtl, height: 54, borderWidth: 1.5, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 16, fontSize: 17, color: C.text, backgroundColor: "#fff" },
  btn: { height: 56, borderRadius: R.md, alignItems: "center", justifyContent: "center", marginTop: 18 },
  btnDark: { backgroundColor: C.ink },
  btnBrand: { backgroundColor: C.brand },
  btnLink: { backgroundColor: "transparent", marginTop: 6, height: 46 },
  btnOutline: { backgroundColor: "#fff", borderWidth: 1.5, borderColor: C.line },
  btnText: { fontSize: 17, fontWeight: "700" },
  seg: { flexDirection: row, backgroundColor: C.bg, borderRadius: R.md, padding: 4, gap: 4 },
  segItem: { flex: 1, height: 46, borderRadius: R.sm, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  segText: { fontSize: 15, fontWeight: "600", color: C.muted },
  segTextOn: { color: C.ink },
  err: { ...rtl, color: C.danger, backgroundColor: C.dangerSoft, borderRadius: R.sm, padding: 12, marginTop: 14, fontSize: 14, lineHeight: 20 },
});

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[ks.chip, on && ks.chipOn]} accessibilityState={{ selected: !!on }}>
      <Text style={[ks.chipText, on && ks.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 1, max = 1000 }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <View style={ks.stepper}>
      <Pressable style={ks.stepBtn} onPress={() => onChange(Math.min(max, value + 1))}><Text style={ks.stepSign}>+</Text></Pressable>
      <Text style={ks.stepVal}>{String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])}</Text>
      <Pressable style={ks.stepBtn} onPress={() => onChange(Math.max(min, value - 1))}><Text style={ks.stepSign}>−</Text></Pressable>
    </View>
  );
}

export const ks = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: "#fff" },
  chipOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  chipText: { fontSize: 14, fontWeight: "600", color: C.text, writingDirection: "rtl" },
  chipTextOn: { color: C.brandDark },
  stepper: { flexDirection: row, alignItems: "center", alignSelf: "flex-end", backgroundColor: C.bg, borderRadius: R.md, padding: 4 },
  stepBtn: { width: 44, height: 44, borderRadius: R.sm, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  stepSign: { fontSize: 22, fontWeight: "700", color: C.ink },
  stepVal: { minWidth: 64, textAlign: "center", fontSize: 20, fontWeight: "800", color: C.ink },
});
