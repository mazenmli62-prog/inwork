import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { Icon } from "./svc";
import { C } from "../theme";

export type LatLng = { lat: number; lng: number };
export type MapPickHandle = { goTo: (p: LatLng) => void };

// Map with a fixed centre pin: the customer moves the map until the pin sits on their home.
const MapPick = forwardRef<MapPickHandle, { start: LatLng; onMove: (p: LatLng) => void; onUserMove?: () => void; height: number; pins?: LatLng[] }>(
  ({ start, onMove, onUserMove, height, pins }, ref) => {
    const map = useRef<MapView>(null);
    // a move asked for before the map is ready would be lost, so it is kept and done once the map is ready
    const ready = useRef(false);
    const waiting = useRef<LatLng | null>(null);
    const move = (p: LatLng) => map.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.004, longitudeDelta: 0.004 }, 500);
    const nowReady = () => {
      if (ready.current) return;
      ready.current = true;
      const p = waiting.current; waiting.current = null;
      if (p) move(p);
    };
    useEffect(() => { const tm = setTimeout(nowReady, 2500); return () => clearTimeout(tm); }, []);
    useImperativeHandle(ref, () => ({ goTo: (p) => { if (ready.current) move(p); else waiting.current = p; } }));
    return (
      <View style={{ height }}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: start.lat, longitude: start.lng, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
          onMapReady={nowReady}
          onRegionChangeComplete={(r, d) => {
            if (waiting.current) { nowReady(); return; }   // still on the start point: the real place comes next
            onMove({ lat: r.latitude, lng: r.longitude }); if (d?.isGesture) onUserMove?.();
          }}
          showsUserLocation
          showsMyLocationButton={false}
          toolbarEnabled={false}
        >
          {(pins || []).map((p, i) => (
            <Marker key={`${p.lat},${p.lng},${i}`} coordinate={{ latitude: p.lat, longitude: p.lng }} tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={s.pro}><Icon name="account-hard-hat" size={16} color="#fff" /></View>
            </Marker>
          ))}
        </MapView>
        <View pointerEvents="none" style={s.pinWrap}>
          <Icon name="map-marker" size={48} color={C.brand} style={s.pin} />
          <View style={s.shadow} />
        </View>
      </View>
    );
  });
export default MapPick;

const s = StyleSheet.create({
  pro: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.brand, borderWidth: 2, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  pinWrap: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  pin: { marginBottom: 44, textShadowColor: "rgba(0,0,0,.25)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 3 } },
  shadow: { position: "absolute", width: 10, height: 4, borderRadius: 5, backgroundColor: "rgba(0,0,0,.25)", top: "50%", marginTop: 2 },
});
