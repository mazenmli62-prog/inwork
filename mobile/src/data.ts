import { sb } from "./supabase";
import { t, money, num, cnt } from "./i18n";

// Same catalogue and pricing rules as the web app (app.js) and the price_request trigger in the database.
export type Factor = { k: string; q_ar: string; q_en?: string; o: { ar: string; en?: string; m: number }[] };
export type JobType = {
  id: number; service: string; name_ar: string; name_en?: string; desc_ar?: string; kind?: string; active: boolean;
  market_price: number; base_fee?: number; min_charge?: number; unit?: string; unit_ar?: string; qty_ar?: string; qty_max?: number;
  factors?: Factor[]; sort?: number;
};
export type Settings = { discount_pct: number; urgent_pct?: number; free_launch?: boolean; [k: string]: any };
export type Profile = { id: string; role: "customer" | "technician" | "admin"; full_name?: string; phone?: string; credit?: number; deleted_at?: string | null; [k: string]: any };

export const CORE = ["plumbing", "electrical", "ac", "appliances", "carpentry", "aluminum"];
export const HOME_FIX = ["painting", "tiling", "gypsum", "plastering", "insulation"];
export const SERVICES = [...CORE, ...HOME_FIX];
export const POPULAR = ["تسليك حوض أو بالوعة", "صيانة وتنظيف تكييف", "كشف عطل أو ماس كهربائي", "تغيير حنفية أو خلاط", "شحن فريون التكييف", "كشف وإصلاح تسريب مياه", "تغيير كالون", "تغيير مفتاح أو بريزة"];
export const SVC_WORDS: Record<string, string> = {
  plumbing: "مياه ميه مية سباك سباكة حنفيه خلاط سيفون بالوعه حوض تسريب تسرب محبس موتور سخان مواسير صرف انسداد مسدود تسليك فلتر",
  electrical: "كهرباء كهربا كهربائي نور لمبه اضاءه نجفه فيشه بريزه مفتاح قاطع لوحه ماس شفاط سلك فصل",
  ac: "تكييف تكيف مكيف فريون تبريد يبرد ساقع حر سبليت",
  appliances: "اجهزه جهاز غساله غسالات ثلاجه تلاجه فريزر ديب سخان بوتاجاز فرن ميكروويف مايكرويف اطباق صحون بايظه عطلانه",
  carpentry: "نجار نجاره باب ابواب كالون قفل دولاب مطبخ ضلفه مفصله خشب اثاث سرير",
  aluminum: "الوميتال المونيوم شباك شبابيك بكر سلك منخل زجاج ازاز",
  painting: "دهان دهانات نقاش نقاشه حائط حيطه رطوبه شرخ شروخ",
  tiling: "سيراميك بورسلين بلاط بلاطه وزره فواصل ارضيه",
  gypsum: "جبس جبسن سقف معلق",
  plastering: "محاره لياسه حائط شرخ",
  insulation: "عزل سطح تسريب رشح نش مياه سقف",
};
export const WHENS = ["today", "now", "tomorrow"] as const;
export const SLOTS = ["any", "morning", "noon", "evening"] as const;
const SLOT_END: Record<string, number> = { any: 21, morning: 12, noon: 16, evening: 21 };
export const slotOpen = (k: string, w: string) => w !== "today" || new Date().getHours() < SLOT_END[k] - 1;
export const todayOver = () => new Date().getHours() >= 20;
export const ACTIVE = ["open", "assigned", "on_the_way", "arrived", "working", "review"];

export const store: { jobTypes: JobType[]; settings: Settings; profile: Profile | null; loaded: boolean } = {
  jobTypes: [], settings: { discount_pct: 10, urgent_pct: 0 }, profile: null, loaded: false,
};

export async function loadAll() {
  const [{ data: p, error: pe }, { data: j }, { data: s }] = await Promise.all([
    sb.rpc("my_profile"),
    sb.from("job_types").select("*").order("sort"),
    sb.from("settings").select("*").eq("id", 1).single(),
  ]);
  if (pe) throw pe;
  const prof = Array.isArray(p) ? p[0] : p;
  if (!prof || !prof.id) throw new Error(t("e_activate"));
  store.profile = prof;
  store.jobTypes = (j || []).filter((x: JobType) => x.kind !== "finish" && SERVICES.includes(x.service));
  if (s) store.settings = s;
  store.loaded = true;
  return store;
}

export const svcName = (k: string) => t("svc_" + k);
export const jobType = (id: number) => store.jobTypes.find((j) => j.id === id);
export const jtName = (j?: JobType) => (j ? j.name_ar : "");
export const jtFactors = (j?: JobType) => (j && Array.isArray(j.factors) ? j.factors.filter((f) => f && f.k && Array.isArray(f.o)) : []);
export const optIdx = (f: Factor, a?: Record<string, number>) => { const i = Number((a || {})[f.k]); return Number.isInteger(i) && i >= 0 && i < f.o.length ? i : 0; };
export const factorMult = (j: JobType, a?: Record<string, number>) => Math.min(3, Math.max(0.5, jtFactors(j).reduce((m, f) => m * Number(f.o[optIdx(f, a)].m || 1), 1)));
export const unitOf = (j?: JobType) => (j && j.unit) || "job";
export const uLabel = (j?: JobType) => (j ? j.unit_ar || t("u_" + unitOf(j)) : "");
export const qLabel = (j?: JobType) => (j ? j.qty_ar || t("qty_" + unitOf(j)) : "");
export const isCount = (j?: JobType) => ["unit", "point", "day", "trip"].includes(unitOf(j));
const urgPct = () => Number(store.settings.urgent_pct ?? 0);
const isUrgent = (j: JobType, when: string) => j.kind === "repair" && when === "now" && urgPct() > 0;
export const fairMarket = (j: JobType, qty: number, a: Record<string, number>, when: string) => {
  const q = unitOf(j) === "job" ? 1 : qty;
  const base = (Number(j.base_fee || 0) + Number(j.market_price) * q) * factorMult(j, a) * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1);
  return Math.round(Math.max(base, Number(j.min_charge) || 0) / 10) * 10;
};
export type Line = { j: number; a: Record<string, number> };
export const lineMarket = (l: Line) => { const j = jobType(l.j)!; return Math.max((Number(j.base_fee || 0) + Number(j.market_price)) * factorMult(j, l.a), Number(j.min_charge) || 0); };
export const unitsMarket = (lines: Line[], when: string) => {
  const j = jobType(lines[0].j)!;
  return Math.round(lines.reduce((s, l) => s + lineMarket(l), 0) * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1) / 10) * 10;
};
export const appPrice = (market: number) => Math.round(market * (1 - Number(store.settings.discount_pct || 0) / 100) / 10) * 10;
export const jobPrice = (j: JobType) => t("from_price", { p: money(appPrice(fairMarket(j, 1, {}, "today"))) });
export const isMultiJob = (j: JobType) => jtFactors(j).some((f) => f.k === "HP");

export const reqLines = (r: any): Line[] | null => (r && Array.isArray(r.lines) && r.lines.length ? r.lines : null);
export const jobName = (r: any) => {
  const ls = reqLines(r);
  if (ls && ls.length > 1) return t("multi_name", { s: svcName(r.service), c: cnt("devices", ls.length) });
  return jtName(jobType(ls ? ls[0].j : r.job_type_id)) || svcName(r.service);
};

// --- search: the same everyday words as the web app ---
const normAr = (s: string) => String(s || "").toLowerCase()
  .replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
const toks = (s: string) => normAr(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const stem = (w: string) => w.replace(/^(وال|بال|فال|كال|ال|و)(?=..)/, "");
const tokMatch = (a: string, b: string) => a === b || (a.length >= 3 && b.startsWith(a)) || (b.length >= 3 && a.startsWith(b));
export function searchIssues(q: string) {
  const words = toks(q).map(stem).filter((w) => w.length > 1);
  if (!words.length) return { jobs: [] as JobType[], svcs: [] as string[] };
  const has = (list: string[], w: string) => list.some((h) => tokMatch(w, h));
  const scored = store.jobTypes.filter((j) => j.active).map((j) => {
    const name = toks(`${j.name_ar} ${j.name_en || ""}`).map(stem);
    const svc = toks(`${SVC_WORDS[j.service] || ""} ${svcName(j.service)}`).map(stem);
    const sc = words.reduce((a, w) => a + (has(name, w) ? 3 : has(svc, w) ? 1 : 0), 0);
    return [sc, j] as const;
  }).filter(([sc]) => sc >= 2).sort((a, b) => b[0] - a[0]);
  const top = scored.length ? scored[0][0] : 0;
  const jobs = scored.filter(([sc]) => sc >= top * 0.7).slice(0, 5).map(([, j]) => j);
  const svcs = SERVICES.filter((k) => words.some((w) => has(toks(`${SVC_WORDS[k]} ${svcName(k)}`).map(stem), w)) || jobs.some((j) => j.service === k)).slice(0, 4);
  return { jobs, svcs };
}
export { money, num };
