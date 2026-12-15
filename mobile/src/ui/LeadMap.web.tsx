import { Text, View } from "react-native";
import { C } from "../theme";
import { Icon } from "./svc";
export default function LeadMap({ height = 170 }: { at: { lat: number; lng: number }; me?: { lat: number; lng: number } | null; height?: number }) {
  return (
    <View style={{ height, borderRadius: 16, backgroundColor: "#DDE7E2", alignItems: "center", justifyContent: "center" }}>
      <Icon name="home-map-marker" size={36} color={C.ink} /><Text style={{ color: C.muted }}>الخريطة تظهر في التطبيق</Text>
    </View>
  );
}
