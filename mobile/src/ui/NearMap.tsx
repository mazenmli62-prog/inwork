import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { C } from "../theme";
import { Icon } from "./svc";

export type NearPro = { lat: number; lng: number; km: number };
// read-only map: the customer's home and the available technicians of the chosen trade (approximate positions)
export default function NearMap({ at, pros, height = 180 }: { at: { lat: number; lng: number }; pros: NearPro[]; height?: number }) {
  const pts = [at, ...pros.slice(0, 10)];
  const lats = pts.map((p) => p.lat), lngs = pts.map((p) => p.lng);
  const d = Math.max(0.02, (Math.max(...lats) - Math.min(...lats)) * 1.5, (Math.max(...lngs) - Math.min(...lngs)) * 1.5);
  return (
    <View style={{ height, borderRadius: 16, overflow: "hidden", alignSelf: "stretch" }}>
      <MapView style={{ flex: 1 }} initialRegion={{ latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2, latitudeDelta: d, longitudeDelta: d }}
        scrollEnabled={false} zoomEnabled={false} rotateEnabled={false} pitchEnabled={false} toolbarEnabled={false}>
        <Marker coordinate={{ latitude: at.lat, longitude: at.lng }}><Icon name="home-map-marker" size={34} color={C.ink} /></Marker>
        {pros.map((p, i) => (
          <Marker key={i} coordinate={{ latitude: p.lat, longitude: p.lng }} tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.brand, borderWidth: 2, borderColor: "#fff", alignItems: "center", justifyContent: "center" }}>
              <Icon name="account-hard-hat" size={15} color="#fff" />
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
