import { forwardRef, useEffect, useImperativeHandle } from "react";
import { Text, View } from "react-native";
import { Icon } from "./svc";
import { C } from "../theme";

export type LatLng = { lat: number; lng: number };
export type MapPickHandle = { goTo: (p: LatLng) => void };

// Web preview only (the real app uses native maps).
const MapPick = forwardRef<MapPickHandle, { start: LatLng; onMove: (p: LatLng) => void; onUserMove?: () => void; height: number; pins?: LatLng[] }>(
  ({ start, onMove, height }, ref) => {
    useImperativeHandle(ref, () => ({ goTo: (p) => onMove(p) }));
    useEffect(() => { onMove(start); }, []);
    return (
      <View style={{ height, backgroundColor: "#DDE7E2", alignItems: "center", justifyContent: "center" }}>
        <Icon name="map-marker" size={48} color={C.brand} />
        <Text style={{ color: C.muted, marginTop: 6 }}>الخريطة تظهر في التطبيق</Text>
      </View>
    );
  });
export default MapPick;
