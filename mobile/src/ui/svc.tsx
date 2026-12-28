import { MaterialCommunityIcons } from "@expo/vector-icons";
import { View } from "react-native";

export const HUE: Record<string, { h: string; hs: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  plumbing: { h: "#2563EB", hs: "#EAF1FE", icon: "water-pump" },
  electrical: { h: "#B7791F", hs: "#FEF5E2", icon: "flash" },
  ac: { h: "#0E8FA3", hs: "#E4F6F8", icon: "snowflake" },
  appliances: { h: "#0D7A5F", hs: "#E3F5EF", icon: "washing-machine" },
  carpentry: { h: "#8A5A33", hs: "#F5EDE6", icon: "hand-saw" },
  aluminum: { h: "#475569", hs: "#EEF1F5", icon: "window-closed-variant" },
  painting: { h: "#C2410C", hs: "#FDEEE6", icon: "format-paint" },
  tiling: { h: "#6D4FD1", hs: "#F0ECFD", icon: "view-grid" },
  gypsum: { h: "#64748B", hs: "#F1F3F6", icon: "home-roof" },
  plastering: { h: "#92703F", hs: "#F6F0E6", icon: "wall" },
  insulation: { h: "#0F766E", hs: "#E4F4F2", icon: "umbrella" },
  cleaning: { h: "#0369A1", hs: "#E3F2FB", icon: "broom" },
  demolition: { h: "#BE185D", hs: "#FCE8F1", icon: "dolly" },
};

export function SvcIcon({ k, size = 44 }: { k: string; size?: number }) {
  const h = HUE[k] || HUE.plumbing;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: h.hs, alignItems: "center", justifyContent: "center" }}>
      <MaterialCommunityIcons name={h.icon} size={size * 0.52} color={h.h} />
    </View>
  );
}
export { MaterialCommunityIcons as Icon };
