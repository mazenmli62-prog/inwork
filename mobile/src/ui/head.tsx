import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, rtl, row } from "../theme";
import { Icon } from "./svc";

// dark screen header: title, optional subtitle, optional back button
export function Head({ title, sub, back, right, children }: { title: string; sub?: string; back?: boolean; right?: React.ReactNode; children?: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.top, { paddingTop: insets.top + 12 }]}>
      <View style={s.row}>
        {back && <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={s.back} hitSlop={8}><Icon name="arrow-right" size={22} color="#fff" /></Pressable>}
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          {!!sub && <Text style={s.sub}>{sub}</Text>}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}
const s = StyleSheet.create({
  top: { backgroundColor: C.ink, paddingHorizontal: 18, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  row: { flexDirection: row, alignItems: "center", gap: 12 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,.1)", alignItems: "center", justifyContent: "center" },
  title: { ...rtl, color: "#fff", fontSize: 22, fontWeight: "800" },
  sub: { ...rtl, color: "#9FB0C6", fontSize: 13.5, marginTop: 3 },
});
