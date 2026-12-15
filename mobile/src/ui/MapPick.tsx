import { forwardRef, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import MapView from "react-native-maps";
import { Icon } from "./svc";
import { C } from "../theme";

export type LatLng = { lat: number; lng: number };
export type MapPickHandle = { goTo: (p: LatLng) => void };

// Map with a fixed centre pin: the customer moves the map until the pin sits on their home.
const MapPick = forwardRef<MapPickHandle, { start: LatLng; onMove: (p: LatLng) => void; onUserMove?: () => void; height: number }>(
  ({ start, onMove, onUserMove, height }, ref) => {
    const map = useRef<MapView>(null);
    useImperativeHandle(ref, () => ({
      goTo: (p) => map.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.004, longitudeDelta: 0.004 }, 500),
    }));
    return (
      <View style={{ height }}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: start.lat, longitude: start.lng, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
          onRegionChangeComplete={(r, d) => { onMove({ lat: r.latitude, lng: r.longitude }); if (d?.isGesture) onUserMove?.(); }}
          showsUserLocation
          showsMyLocationButton={false}
          toolbarEnabled={false}
        />
        <View pointerEvents="none" style={s.pinWrap}>
          <Icon name="map-marker" size={48} color={C.brand} style={s.pin} />
          <View style={s.shadow} />
        </View>
      </View>
    );
  });
export default MapPick;

const s = StyleSheet.create({
  pinWrap: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  pin: { marginBottom: 44, textShadowColor: "rgba(0,0,0,.25)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 3 } },
  shadow: { position: "absolute", width: 10, height: 4, borderRadius: 5, backgroundColor: "rgba(0,0,0,.25)", top: "50%", marginTop: 2 },
});
