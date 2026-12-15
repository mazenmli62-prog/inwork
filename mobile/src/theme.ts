export const C = {
  ink: "#0B1526",
  ink2: "#162745",
  brand: "#0EA371",
  brandDark: "#0A7F58",
  brandBright: "#19C98A",
  brandSoft: "#E7F6EF",
  bg: "#F4F6F8",
  card: "#FFFFFF",
  text: "#0E1726",
  muted: "#64748B",
  line: "#E2E8F0",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  warn: "#B45309",
  warnSoft: "#FFFBEB",
};
export const R = { sm: 10, md: 14, lg: 20, xl: 28 };
// Arabic-first layout: explicit RTL so it renders the same in Expo Go and store builds
export const rtl = { writingDirection: "rtl" as const, textAlign: "right" as const };
export const row = "row-reverse" as const;
