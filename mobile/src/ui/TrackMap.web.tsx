import { forwardRef, useImperativeHandle } from "react";
import { Text, View } from "react-native";
import { C } from "../theme";
import { Icon } from "./svc";
import type { LL } from "../job";
export type TrackMapHandle = { fit: () => void };
const TrackMap = forwardRef<TrackMapHandle, { home: LL; tech?: LL | null; route?: LL[]; height: number }>(({ height }, ref) => {
  useImperativeHandle(ref, () => ({ fit: () => {} }));
  return <View style={{ height, backgroundColor: "#DDE7E2", alignItems: "center", justifyContent: "center" }}><Icon name="map-marker-path" size={40} color={C.brand} /><Text style={{ color: C.muted }}>الخريطة تظهر في التطبيق</Text></View>;
});
export default TrackMap;
