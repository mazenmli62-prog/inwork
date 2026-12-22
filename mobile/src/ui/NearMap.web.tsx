import { Text, View } from "react-native";
import { C } from "../theme";
import { Icon } from "./svc";
export type NearPro = { lat: number; lng: number; km: number };
export default function NearMap({ height = 180 }: { at: { lat: number; lng: number }; pros: NearPro[]; height?: number }) {
  return (
    <View style={{ height, borderRadius: 16, backgroundColor: "#DDE7E2", alignItems: "center", justifyContent: "center", alignSelf: "stretch" }}>
      <Icon name="account-hard-hat" size={34} color={C.brand} /><Text style={{ color: C.muted }}>الخريطة تظهر في التطبيق</Text>
    </View>
  );
}
