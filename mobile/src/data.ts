import { sb } from "./supabase";
import { t, money, num, cnt, fmtDate } from "./i18n";

// Same catalogue and pricing rules as the web app (app.js) and the price_request trigger in the database.
export type Factor = { k: string; q_ar: string; q_en?: string; o: { ar: string; en?: string; m: number }[] };
export type JobType = {
  id: number; service: string; name_ar: string; name_en?: string; desc_ar?: string; kind?: string; active: boolean;
  market_price: number; base_fee?: number; min_charge?: number; quote_only?: boolean; media_required?: boolean; unit?: string; unit_ar?: string; qty_ar?: string; qty_max?: number;
  factors?: Factor[]; sort?: number;
};
export type Settings = { discount_pct: number; urgent_pct?: number; free_launch?: boolean; [k: string]: any };
export type Profile = { id: string; role: "customer" | "technician" | "admin"; full_name?: string; phone?: string; credit?: number; deleted_at?: string | null; [k: string]: any };

export const CORE = ["plumbing", "electrical", "ac", "appliances", "carpentry", "aluminum"];
export const HOME_FIX = ["painting", "tiling", "gypsum", "plastering", "insulation", "demolition"];
export const CLEANING = ["cleaning"];
// one trade each, except that a plumber may also take insulation and leaks
const PAIR = ["plumbing", "insulation"];
export const toggleTrade = (cur: string[], k: string) => cur.includes(k) ? cur.filter((x) => x !== k) : cur.length && [...cur, k].every((x) => PAIR.includes(x)) ? PAIR : [k];
export const MIN_WORK = 3, MAX_WORK = 8;
export const SERVICES = [...CORE, ...HOME_FIX, ...CLEANING];
// inspections are priced outside the app, and cleaning has no defect to come back for: neither carries the 30-day guarantee
export const noGuarantee = (r: any) => !!r && (r.quote_only || r.service === "cleaning");
export const POPULAR = ["معاينة سباكة", "معاينة كهرباء", "معاينة نجارة", "تسليك حوض أو بالوعة", "صيانة وتنظيف تكييف", "كشف عطل أو ماس كهربائي", "تغيير حنفية أو خلاط", "شحن فريون التكييف", "كشف وإصلاح تسريب مياه", "تغيير كالون", "تغيير مفتاح أو بريزة"];
export const SVC_WORDS: Record<string, string> = {
  cleaning: "نظافه تنضيف تنظيف منظف غسيل مسح كنس تلميع شقه شقق فيلا فلل عامله نظافه",
  demolition: "تعتيل تعتيله شيل نقل تنزيل تطليع تشوين شكاير عمال عامل يوميه رفع اسمنت رمل طوب",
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
// an amount a chosen option adds to the unit price (e.g. +20 per m² inside a compound), as on the server
export const factorAdd = (j: JobType, a?: Record<string, number>) => jtFactors(j).reduce((s, f) => s + Number((f.o[optIdx(f, a)] as any).add || 0), 0);
export const unitRate = (j: JobType, a?: Record<string, number>) => Math.round(Number(j.market_price) * factorMult(j, a) + factorAdd(j, a));
// minimum charge: a chosen option may carry its own (e.g. the day rate of the area), as on the server
export const minFor = (j: JobType, a?: Record<string, number>) => { let m: number | null = null; for (const f of jtFactors(j)) { const o: any = f.o[optIdx(f, a)]; if (o && o.min != null) m = Math.max(m || 0, Number(o.min)); } const b = m ?? (Number(j.min_charge) || 0); const mq = Number((j as any).min_qty) || 0; return mq > 0 ? Math.max(b, mq * (Number(j.market_price) * factorMult(j, a) + factorAdd(j, a))) : b; };
export const unitOf = (j?: JobType) => (j && j.unit) || "job";
export const uLabel = (j?: JobType) => (j ? j.unit_ar || t("u_" + unitOf(j)) : "");
export const qLabel = (j?: JobType) => (j ? j.qty_ar || t("qty_" + unitOf(j)) : "");
export const isCount = (j?: JobType) => ["unit", "point", "day", "trip"].includes(unitOf(j));
const urgPct = () => Number(store.settings.urgent_pct ?? 0);
const isUrgent = (j: JobType, when: string) => j.kind === "repair" && when === "now" && urgPct() > 0;
export const fairMarket = (j: JobType, qty: number, a: Record<string, number>, when: string) => {
  const q = unitOf(j) === "job" ? 1 : qty;
  const base = ((Number(j.base_fee || 0) + Number(j.market_price) * q) * factorMult(j, a) + factorAdd(j, a) * q) * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1);
  return Math.round(Math.max(base, minFor(j, a)) / 10) * 10;
};
export type Line = { j: number; a: Record<string, number>; q?: number };
// an item line with its own quantity (several items in one request, e.g. floor tiles + skirting): no per-line minimum
export const lineRaw = (l: Line) => { const j = jobType(l.j)!; const q = unitOf(j) === "job" ? 1 : Math.max(1, Number(l.q) || 1); return (Number(j.base_fee || 0) + Number(j.market_price) * q) * factorMult(j, l.a) + factorAdd(j, l.a) * q; };
// the whole request: items added up, never below the highest minimum among them (one visit), as on the server
export const itemsMarket = (lines: Line[], when: string) => {
  const j = jobType(lines[0].j)!;
  const tot = Math.max(lines.reduce((s, l) => s + lineRaw(l), 0), ...lines.map((l) => minFor(jobType(l.j)!, l.a)));
  return Math.round(tot * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1) / 10) * 10;
};
export const hasArea = (j?: JobType) => jtFactors(j).some((f) => f.k === "AREA");
export const shortName = (j?: JobType) => (j ? j.name_ar.replace(/\s*\([^)]*\)\s*/g, " ").trim() : "");
export const isItemLines = (r: any) => { const ls = reqLines(r); return !!ls && ls.some((l) => l.q != null); };
// "تركيب أرضيات — ٢٠ م² • بورسلين 60×120" (the area choice is the same for every line, so it is left out)
export const lineSpec = (l: Line) => {
  const j = jobType(l.j); if (!j) return "";
  const ans = jtFactors(j).filter((f) => f.k !== "AREA").map((f) => f.o[optIdx(f, l.a)].ar);
  const q = l.q != null && unitOf(j) !== "job" ? `${num(Number(l.q))} ${uLabel(j)}` : "";
  return [shortName(j) + (q ? ` — ${q}` : ""), ...ans].join(" • ");
};
export const lineMarket = (l: Line) => { const j = jobType(l.j)!; return Math.max((Number(j.base_fee || 0) + Number(j.market_price)) * factorMult(j, l.a) + factorAdd(j, l.a), minFor(j, l.a)); };
export const unitsMarket = (lines: Line[], when: string) => {
  const j = jobType(lines[0].j)!;
  return Math.round(lines.reduce((s, l) => s + lineMarket(l), 0) * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1) / 10) * 10;
};
// the catalogue holds the real market price (what the customer pays, what the technician earns);
// the struck-through reference is that price raised by the settings percentage
export const shownMarket = (actual: number) => Math.round(actual * (1 + Number(store.settings.discount_pct || 0) / 100) / 10) * 10;
// inspection only, at a fixed fee: the technician sets the repair price after the visit and agrees it with the customer directly, outside the app
export const isQuote = (x: any) => !!(x && x.quote_only);
// lowest price of one unit across the areas the item is priced for
export const fromPrice = (j: JobType) => { const f = jtFactors(j).find((x) => x.k === "AREA"); return Math.min(...(f ? f.o.map((_, i) => fairMarket(j, 1, { AREA: i }, "today")) : [fairMarket(j, 1, {}, "today")])); };
export const jobPrice = (j: JobType) => isQuote(j) ? t("q_price", { p: money(j.market_price) }) : t("from_price", { p: money(fromPrice(j)) });
export const isMultiJob = (j: JobType) => jtFactors(j).some((f) => f.k === "HP");

export const reqLines = (r: any): Line[] | null => (r && Array.isArray(r.lines) && r.lines.length ? r.lines : null);
export const jobName = (r: any) => {
  const ls = reqLines(r);
  if (ls && ls.length > 1 && ls.some((l) => l.q != null)) return ls.length === 2 ? ls.map((l) => shortName(jobType(l.j))).join(" + ") : t("multi_name", { s: svcName(r.service), c: cnt("items", ls.length) });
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
    const sc = words.reduce((a, w) => a + (has(name, w) ? 3 : has(svc, w) ? (isQuote(j) ? 2 : 1) : 0), 0);
    return [sc, j] as const;
  }).filter(([sc]) => sc >= 2).sort((a, b) => b[0] - a[0]);
  const top = scored.length ? scored[0][0] : 0;
  const jobs = scored.filter(([sc]) => sc >= top * 0.7).slice(0, 5).map(([, j]) => j);
  const svcs = SERVICES.filter((k) => words.some((w) => has(toks(`${SVC_WORDS[k]} ${svcName(k)}`).map(stem), w)) || jobs.some((j) => j.service === k)).slice(0, 4);
  return { jobs, svcs };
}
export { money, num };

// ---------- suggest an item and a quantity from what the customer typed (free, rule-based) ----------
// broken plurals and everyday words, mapped to the singular used in item names
const SYN: Record<string, string> = {
  ادراج: "درج", سحابات: "مجاري", سحابه: "مجاري", ابواب: "باب", ضلف: "ضلفه", رفوف: "رف", ارفف: "رف", مفاصل: "مفصلات", مفصله: "مفصلات",
  كراسي: "كرسي", ترابيزات: "ترابيزه", طرابيزه: "ترابيزه", شبابيك: "شباك", حنفيات: "حنفيه", لمبات: "لمبه", اكر: "اكره", مقابض: "مقبض",
  ترابيس: "ترباس", اوضه: "غرفه", اوض: "غرفه", غرف: "غرفه", حيطان: "حائط", حيطه: "حائط", تلفزيونات: "تلفزيون", شاشه: "تلفزيون", شاشات: "تلفزيون",
  كوالين: "كالون", قفل: "كالون", اقفال: "كالون", دواليب: "دولاب", سراير: "سرير", مخلوع: "تصليح", مخلوعه: "تصليح", مكسور: "تصليح", مكسوره: "تصليح",
  بايظ: "تصليح", بايظه: "تصليح", واقع: "تصليح", واقعه: "تصليح", متخلخل: "متخلخله", بيتهز: "متخلخله", بتتهز: "متخلخله", تعليق: "تركيب", اعلق: "تركيب", اركب: "تركيب",
  عواميد: "عود", اعواد: "عود", نيشات: "نيش", مطابخ: "مطبخ", مسطح: "م2", مربع: "م2",
};
const NUM_WORDS: Record<string, number> = { واحد: 1, واحده: 1, اتنين: 2, اثنين: 2, اتنان: 2, تلاته: 3, ثلاثه: 3, تلات: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, تمانيه: 8, ثمانيه: 8, تمن: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10 };
const VERBS = ["تصليح", "تركيب", "تغيير", "ضبط", "فك", "اصلاح"];
const plain = (w: string) => { const x = stem(w); return SYN[x] || x.replace(/(ات|ين|ون)$/, "") || x; };
export function suggestFromText(text: string, service: string) {
  const raw = normAr(text).replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  const words = toks(raw).map(plain).filter((w) => w.length > 1);
  if (words.length < 2 && !/\d/.test(raw)) return [] as { j: JobType; qty: number }[];
  const has = (list: string[], w: string) => list.some((h) => tokMatch(w, h));
  const scored = store.jobTypes.filter((j: any) => j.active && j.service === service && !j.is_inspection).map((j: any) => {
    const name = toks(j.name_ar).map(plain), unit = toks(`${j.unit_ar || ""} ${j.qty_ar || ""}`).map(plain), d = toks(j.desc_ar || "").map(plain);
    // action words (fix, install, replace) only tip the balance; the object named decides the item
    const sc = words.reduce((a, w) => a + (VERBS.includes(w) ? (has(name, w) ? 1 : 0) : has(name, w) ? 3 : has(unit, w) ? 2 : has(d, w) ? 1 : 0), 0);
    return [sc, j as JobType] as const;
  }).filter(([sc]) => sc >= 3).sort((a, b) => b[0] - a[0]);
  if (!scored.length) return [];
  // the first number the customer wrote, in digits or in words
  const m = raw.match(/\d+(\.\d+)?/);
  let n = m ? Number(m[0]) : 0;
  if (!n) for (const w of toks(raw)) if (NUM_WORDS[stem(w)]) { n = NUM_WORDS[stem(w)]; break; }
  const top = scored[0][0];
  return scored.filter(([sc]) => sc >= top * 0.75).slice(0, 2).map(([, j]) => {
    const q = unitOf(j) === "job" || !n ? 1 : Math.min(Number(j.qty_max) || 1000, isCount(j) ? Math.round(n) : Math.ceil(n));
    return { j, qty: Math.max(1, q) };
  });
}

// ---------- requests, offers, technicians ----------
export const SEARCH_SEC = 600;   // customer search window
export const OFFER_SEC = 180;    // each offer stays open 3 minutes
export const RADIUS_KM = 5;
// a technician gets every request in his city (25 km around him when either side is outside the listed cities)
export const sameArea = (r: any, p: any) => { if (r.city && p.city) return r.city === p.city; const k = distanceKm(p.lat, p.lng, r.lat, r.lng); return k == null || k <= 25; };
export const LIVE = ["assigned", "on_the_way", "arrived"];
export const FREE = () => !!store.settings.free_launch;
export const searchDeadline = (r: any) => new Date(r.search_started_at || r.created_at).getTime() + SEARCH_SEC * 1000;
export const offerDeadline = (o: any) => new Date(o.updated_at || o.created_at).getTime() + OFFER_SEC * 1000;
// "today" and "tomorrow" were chosen on the day of the request, so later they turn into the real date
const whenDay = (r: any) => {
  const key = "when_" + r.when_text, made = new Date(r.created_at || NaN);
  if (isNaN(+made)) return t(key);
  if (r.when_text === "now" && Date.now() - +made < 12 * 3600e3 && !r.done_at) return t(key);
  const day = (d: Date, add = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);
  let visit = day(made, r.when_text === "tomorrow" ? 1 : 0);
  const again = new Date(r.search_started_at || NaN);
  if (!isNaN(+again) && +day(again) > +visit) visit = day(again);      // searched again on a later day
  const now = new Date();
  if (+visit === +day(now)) return t("when_today");
  if (+visit === +day(now, 1)) return t("when_tomorrow");
  return fmtDate(visit);
};
export const whenText = (r: any) => whenDay(r) + (r.time_slot && r.time_slot !== "any" && r.when_text !== "now" ? " • " + t("slot_" + r.time_slot) : "");
export function distanceKm(a1?: number | null, o1?: number | null, a2?: number | null, o2?: number | null) {
  if ([a1, o1, a2, o2].some((v) => v == null)) return null;
  const R = 6371, toR = (x: number) => (x * Math.PI) / 180;
  const dA = toR(a2! - a1!), dO = toR(o2! - o1!);
  const h = Math.sin(dA / 2) ** 2 + Math.cos(toR(a1!)) * Math.cos(toR(a2!)) * Math.sin(dO / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export async function profilesMap(ids: string[]) {
  ids = [...new Set(ids.filter(Boolean))];
  if (!ids.length) return {} as Record<string, any>;
  const { data } = await sb.from("profiles").select("id,role,status,full_name,rating_avg,rating_count,jobs_count,lat,lng,avatar_url,years_exp,area,services,bio,work_photos,created_at").in("id", ids);
  const map: Record<string, any> = {};
  (data || []).forEach((p: any) => (map[p.id] = p));
  return map;
}
export const ansShort = (r: any) => {
  const ls = reqLines(r);
  if (ls) return ls.length === 1 ? jtFactors(jobType(ls[0].j)).map((f) => f.o[optIdx(f, ls[0].a)].ar).join(" • ") : "";
  return jtFactors(jobType(r.job_type_id)).map((f) => f.o[optIdx(f, r.answers)].ar).join(" • ");
};
export const qtyText = (r: any) => {
  const ls = reqLines(r); if (ls) return ls.some((l) => l.q != null) ? cnt("items", ls.length) : cnt("devices", ls.length);
  const j = jobType(r.job_type_id); return unitOf(j) === "job" ? "" : `${num(Number(r.quantity))} ${uLabel(j)}`;
};
export const qtyDesc = (r: any) => [qtyText(r), ansShort(r)].filter(Boolean).join(" • ");
// estimated working time: first unit + each extra unit
export const estMinutes = (r: any): number | null => {
  const ls = reqLines(r);
  if (ls && ls.some((l) => l.q != null)) { let m = 0; for (const l of ls) { const j: any = jobType(l.j); if (!j || !j.est_min) return null; const q = unitOf(j) === "job" ? 1 : Math.max(1, Number(l.q) || 1); m += (Number(j.est_min) + Number(j.est_unit_min || 0) * (q - 1)) * factorMult(j, l.a); } return Math.round(m); }
  if (ls) { const seen = new Set<number>(); let m = 0; for (const l of ls) { const j: any = jobType(l.j); if (!j || !j.est_min) return null; m += (seen.has(l.j) ? Number(j.est_unit_min || j.est_min) : Number(j.est_min)) * factorMult(j, l.a); seen.add(l.j); } return Math.round(m); }
  const j: any = jobType(r.job_type_id); if (!j || !j.est_min) return null;
  const q = unitOf(j) === "job" ? 1 : Math.max(1, Number(r.quantity) || 1);
  return Math.round((Number(j.est_min) + Number(j.est_unit_min || 0) * (q - 1)) * factorMult(j, r.answers));
};
export const fmtDur = (min: number) => {
  if (min < 60) { const m = Math.max(15, Math.round(min / 5) * 5); return `${num(m)} ${m >= 3 && m <= 10 ? "دقائق" : "دقيقة"}`; }
  if (min >= 420) return t("dur_day");
  const h = Math.round(min / 30) / 2, whole = Math.floor(h), half = h % 1 !== 0;
  const base = whole === 1 ? "ساعة" : whole === 2 ? "ساعتان" : `${num(whole)} ساعات`;
  return half ? `${base} ونصف` : base;
};
export const perHour = (net: number, min: number | null) => (min ? Math.round((net / (min / 60)) / 10) * 10 : null);
export const commissionPct = (repeat: boolean) => (FREE() ? 0 : repeat ? Number(store.settings.repeat_commission_pct ?? store.settings.commission_pct) : Number(store.settings.commission_pct || 0));
export const maxOffer = (r: any) => { const b = Number(r.app_price || r.market_price || 0); if (!b) return Number(r.offered_price) + 1000;
  // the real price + a percentage, kept between a minimum and a maximum amount
  const s = store.settings; return Math.round((b + Math.min(Math.max(b * Number(s.max_offer_up_pct ?? 50) / 100, Number(s.max_offer_min ?? 150)), Number(s.max_offer_add ?? 1000))) / 10) * 10; };
export const finishBonus = (price: number, fee: number) => Math.min(Math.round((Number(price) || 0) * Number(store.settings.finish_bonus_pct || 0) / 100), fee);
// what makes a job worth taking (technician side only; never shown to customers)
export function perks(r: any, price: number, pct: number) {
  const b = r.price_basis || {}, j = jobType(r.job_type_id), fee = Math.round(price * pct / 100);
  const out: string[] = [];
  const fb = finishBonus(price, fee);
  if (fb > 0) out.push(t("perk_finish", { n: money(fb) }));
  if (Number(b.base_fee) > 0) out.push(t("perk_visit", { n: money(b.base_fee) }));
  const ls = reqLines(r);
  if (ls) out.push(t("perk_devices", { c: ls.some((l) => l.q != null) ? cnt("items", ls.length) : cnt("devices", ls.length) }));
  else if (j && unitOf(j) !== "job" && Number(b.qty) > 1) out.push(t("perk_units", { q: num(Number(b.qty)), u: uLabel(j) }));
  if (!ls) { const spec = jtFactors(j).map((f) => f.o[optIdx(f, r.answers)]).filter((o) => Number(o.m) > 1).map((o) => o.ar); if (spec.length) out.push(t("perk_spec", { s: spec.join("، ") })); }
  out.push(t("perk_parts"));
  if (r.km != null && r.km < 3) out.push(t("perk_near"));
  return out;
}
