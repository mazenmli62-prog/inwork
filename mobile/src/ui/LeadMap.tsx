import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { C } from "../theme";
import { Icon } from "./svc";

// small read-only map: the customer's area and the technician's own position
export default function LeadMap({ at, me, height = 170 }: { at: { lat: number; lng: number }; me?: { lat: number; lng: number } | null; height?: number }) {
  const pts = me ? [at, me] : [at];
  const lat = pts.reduce((s, p) => s + p.lat, 0) / pts.length, lng = pts.reduce((s, p) => s + p.lng, 0) / pts.length;
  const d = me ? Math.max(0.02, Math.abs(at.lat - me.lat) * 2.6, Math.abs(at.lng - me.lng) * 2.6) : 0.03;
  return (
    <View style={{ height, borderRadius: 16, overflow: "hidden" }}>
      <MapView style={{ flex: 1 }} initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: d, longitudeDelta: d }}
        scrollEnabled={false} zoomEnabled={false} rotateEnabled={false} pitchEnabled={false} toolbarEnabled={false}>
        <Marker coordinate={{ latitude: at.lat, longitude: at.lng }}><Icon name="home-map-marker" size={36} color={C.ink} /></Marker>
        {me && <Marker coordinate={{ latitude: me.lat, longitude: me.lng }}><Icon name="account-hard-hat" size={30} color={C.brand} /></Marker>}
      </MapView>
    </View>
  );
}
