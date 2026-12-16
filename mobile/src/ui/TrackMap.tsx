import { forwardRef, useImperativeHandle, useRef } from "react";
import { View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { C } from "../theme";
import { Icon } from "./svc";
import type { LL } from "../job";

export type TrackMapHandle = { fit: () => void };
// home pin, the technician's live position and the road route between them
const TrackMap = forwardRef<TrackMapHandle, { home: LL; tech?: LL | null; route?: LL[]; height: number }>(({ home, tech, route, height }, ref) => {
  const map = useRef<MapView>(null);
  const fit = () => {
    const pts = [home, ...(tech ? [tech] : [])].map((p) => ({ latitude: p.lat, longitude: p.lng }));
    if (pts.length > 1) map.current?.fitToCoordinates(pts, { edgePadding: { top: 70, bottom: 70, left: 50, right: 50 }, animated: true });
    else map.current?.animateToRegion({ ...pts[0], latitudeDelta: 0.02, longitudeDelta: 0.02 }, 400);
  };
  useImperativeHandle(ref, () => ({ fit }));
  return (
    <View style={{ height }}>
      <MapView ref={map} style={{ flex: 1 }} onMapReady={fit} toolbarEnabled={false}
        initialRegion={{ latitude: home.lat, longitude: home.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}>
        {route && route.length > 1 && <Polyline coordinates={route.map((p) => ({ latitude: p.lat, longitude: p.lng }))} strokeColor={C.brand} strokeWidth={5} />}
        <Marker coordinate={{ latitude: home.lat, longitude: home.lng }}><Icon name="home-map-marker" size={38} color={C.ink} /></Marker>
        {tech && (
          <Marker coordinate={{ latitude: tech.lat, longitude: tech.lng }} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.brand, borderWidth: 3, borderColor: "#fff", alignItems: "center", justifyContent: "center" }}>
              <Icon name="car" size={20} color="#fff" />
            </View>
          </Marker>
        )}
      </MapView>
    </View>
  );
});
export default TrackMap;
