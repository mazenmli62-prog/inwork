import { sb } from "./supabase";
import { jobType, reqLines, store, noGuarantee } from "./data";
import { num, numD, t } from "./i18n";

// Same rules as the web app (app.js): steps, parts, inspection, contact.
export const NEXT_STEP: Record<string, string> = { assigned: "arrived", on_the_way: "arrived", arrived: "working", working: "review" };
export const CHAT_OPEN = ["assigned", "on_the_way", "arrived", "working", "review"];
export const FLOW = ["الفني في الطريق", "المعاينة", "تم العمل"];
export const FLOW_CLEAN = ["العامل في الطريق", "وصل العامل", "تم التنظيف"];
export const FLOW_QUOTE = ["الفني في الطريق", "المعاينة", "انتهت المعاينة"];
// inspection-only requests end when the technician finishes the visit
export const nextStep = (r: any): string | undefined => (r.quote_only && r.status === "arrived" ? "done" : NEXT_STEP[r.status]);
export const STEP_OF: Record<string, number> = { assigned: 0, on_the_way: 0, arrived: 1, working: 1, review: 2, done: 2 };
export const GUARANTEE_DAYS = 30;
export const reviewSec = (r: any) => (Number(r.review_hours) || 48) * 3600;
export const reviewEnd = (r: any) => (r.review_at ? new Date(r.review_at).getTime() + reviewSec(r) * 1000 : 0);
export const guaranteeEnd = (r: any) => (r.done_at && !noGuarantee(r) ? new Date(new Date(r.done_at).getTime() + GUARANTEE_DAYS * 864e5) : null);

// inspection checklist (merged across devices for multi-device requests)
export const checklistOf = (r: any): string[] => {
  const ids = reqLines(r) ? [...new Set(reqLines(r)!.map((l) => l.j))] : [r.job_type_id];
  const out: string[] = [];
  ids.forEach((id) => ((jobType(id) as any)?.checklist_ar || []).forEach((x: string) => { if (!out.includes(x)) out.push(x); }));
  return out;
};

// parts list written by the technician
export type Mat = { name: string; qty: number; unit: string; note?: string; price?: number };
export const MAT_UNITS = ["pc", "bag", "m", "m2", "l", "kg", "ton", "roll", "box", "can"];
export const MAT_SUGG: Record<string, string[]> = {
  plumbing: ["مواسير بي بي آر", "أكواع وتيهات", "محابس", "مواسير صرف", "شريط تيفلون", "خلاط"],
  electrical: ["سلك 2 مم", "سلك 3 مم", "خراطيم", "علب", "قواطع", "مفاتيح وبرايز"],
  ac: ["مواسير نحاس", "عزل مواسير", "خرطوم صرف", "حامل وحدة خارجية", "فريون"],
  carpentry: ["مفصلات", "كالون", "مقابض", "مجاري أدراج", "مسامير ومجاري"],
  aluminum: ["قطاعات ألوميتال", "زجاج", "بكر", "كاوتش", "سيليكون"],
  painting: ["سيلر", "معجون", "دهان بلاستيك", "صنفرة", "شريط لاصق"],
  plastering: ["أسمنت", "رمل", "جير", "شبك", "زوايا"],
  tiling: ["سيراميك", "بورسلين", "لاصق سيراميك", "روبة", "أسمنت", "رمل"],
  gypsum: ["ألواح جبس بورد", "قطاعات معدنية", "شريط فواصل", "معجون جبس", "مسامير"],
  insulation: ["لفائف عزل (ممبرين)", "عزل أسمنتي", "برايمر", "فوم"],
};
export const matUnit = (u: string) => t("mu_" + (MAT_UNITS.includes(u) ? u : "pc"));
export const matList = (r: any): Mat[] => (Array.isArray(r.materials) ? r.materials : []);
export const fmtQty = (q: number) => String(Number(q)).replace(/\.0+$/, "");
export const partsTotal = (r: any) => Math.round(matList(r).reduce((a, m) => a + Number(m.price || 0) * Number(m.qty || 0), 0));
export const partsFee = (r: any) => (matList(r).length ? Number(r.parts_fee || 0) : 0);
export const partsDue = (r: any) => (r.parts_mode === "tech" ? Number(r.parts_total ?? partsTotal(r)) + partsFee(r) : 0);
export const feeMax = (tot: number) => Math.min(500, Math.max(100, Math.round((tot * 0.25) / 10) * 10));
export const feeSuggest = (tot: number) => Math.min(300, Math.max(50, Math.round((tot * 0.15) / 10) * 10));

export async function getContact(reqId: string, status: string): Promise<string | null> {
  if (!CHAT_OPEN.includes(status)) return null;
  const { data } = await sb.rpc("get_contact", { p_request: reqId });
  return (data as string) || null;
}
const PHONE_RX = /(\+?\s*2?0?\s*)?0?1[0-9]([\s.\-]*[0-9]){8,}|[0-9]([\s.\-]*[0-9]){9,}/;
export const hasPhone = (s: string) => PHONE_RX.test(String(s).replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))));

// ---------- routes (OSRM, free) ----------
export type LL = { lat: number; lng: number };
export type Route = { ok: boolean; coords: LL[]; km: number; min: number };
const TRAFFIC = 1.35;
export const dKm = (a: LL, b: LL) => {
  const R = 6371, toR = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(toR(b.lat - a.lat) / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(toR(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
export async function fetchRoute(from: LL, to: LL): Promise<Route> {
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, { signal: ctl.signal });
    clearTimeout(tm);
    const j = await res.json();
    const rt = j.routes && j.routes[0];
    if (j.code !== "Ok" || !rt) throw new Error("no route");
    return { ok: true, coords: rt.geometry.coordinates.map(([lng, lat]: number[]) => ({ lat, lng })), km: rt.distance / 1000, min: Math.max(1, Math.round((rt.duration * TRAFFIC) / 60)) };
  } catch {
    const d = dKm(from, to) * 1.35;
    return { ok: false, coords: [from, to], km: d, min: Math.max(1, Math.round((d / 22) * 60)) };
  }
}
export const fmtDist = (km: number) => (km < 1 ? t("dist_m", { n: num(Math.max(50, Math.round(km * 20) * 50)) }) : t("dist_km", { n: numD(km.toFixed(1)) }));

export async function reportIssue(r: any, kind: "inspection" | "warranty" | "problem", body: string, photos: string[]) {
  const { error } = await sb.from("reports").insert({ request_id: r.id, reporter_id: store.profile!.id, body, kind, photos });
  if (error) throw error;
}
