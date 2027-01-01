/* =========================================================
   inwork — inDrive-style marketplace for home technicians
   Plain JS + Supabase + Leaflet + OSRM. No build step. Arabic / English.
   ========================================================= */
(function () {
  "use strict";

  const CFG = window.APP_CONFIG;
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "inwork-auth" },
  });

  // ---------------- language ----------------
  let LANG = localStorage.getItem("lang") || "ar";
  if (!window.I18N[LANG]) LANG = "ar";
  const t = (k, vars) => {
    let s = (window.I18N[LANG][k] ?? window.I18N.ar[k] ?? k);
    if (vars) Object.keys(vars).forEach((v) => { s = String(s).split(`{${v}}`).join(vars[v]); });
    return s;
  };
  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = t("dir");
  }
  function setLang(code) { LANG = code; localStorage.setItem("lang", code); applyLang(); setNav(); router(); }
  applyLang();

  // ---------------- icons ----------------
  const P = {
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
    tools: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    workers: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21c0-3-1.8-5.5-4.5-6.5"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    drop: '<path d="M12 3s7 7.6 7 12a7 7 0 0 1-14 0c0-4.4 7-12 7-12z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    snow: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1L19.1 4.9"/>',
    saw: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><path d="M9 7h6v5H9z"/><circle cx="15.5" cy="15" r="1" fill="currentColor"/>',
    roller: '<rect x="3" y="3" width="15" height="6" rx="1.5"/><path d="M18 6h3v5h-9v3"/><rect x="10" y="14" width="4" height="7" rx="1"/>',
    trowel: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 9.3v5.4M9 14.7V20"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    ceiling: '<path d="M2 5h20"/><path d="M5 5v4h14V5"/><path d="M12 9v4"/><path d="M8 17a4 4 0 0 1 8 0z"/>',
    window: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h18"/>',
    umbrella: '<path d="M2 12a10 10 0 0 1 20 0z"/><path d="M12 12v7a2 2 0 0 0 4 0"/>',
    hammer: '<path d="M15 12l-8.4 8.4a2.1 2.1 0 1 1-3-3L12 9"/><path d="M18 15l4-4"/><path d="M21.5 11.5l-1.9-1.9A2 2 0 0 1 19 8.2V7l-2.3-2.3A6 6 0 0 0 12.5 3H9l.9.8A6.2 6.2 0 0 1 12 8.4V10l2 2h1.2a2 2 0 0 1 1.4.6l1.9 1.9"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2z"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
    arrow: '<path d="M12 3l7 18-7-4-7 4z"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    back: '<path d="M9 18l6-6-6-6"/>',
    chev: '<path d="M15 18l-6-6 6-6"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldok: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    skip: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5M12 17h.01"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    wa: '<path d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.3A11 11 0 0 0 20.5 3.5z"/><path d="M8.5 7.5c.3-.6.6-.6 1-.6h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.6.8c-.1.2-.2.3 0 .6a8 8 0 0 0 3.6 3.2c.3.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.2.4.4 0 .6-.2 1.4-.9 1.8-.7.4-1.6.6-3.6-.2a11.6 11.6 0 0 1-5.2-4.6c-.8-1.3-.9-2.5-.2-3.9z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    dots: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
    house: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    broom: '<path d="M19 3l-7 8"/><path d="M8.5 9.5l5.5 4.8-2 3.2c-2 2.6-5.5 3.5-9 3 2.300-1.600 2.800-3.200 3-5.500.2-2.300.8-4 2.500-5.500z"/><path d="M8 20l1.500-3"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    washer: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M8 6h.01M11 6h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  };
  const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24">${P[n] || ""}</svg>`;

  // ---------------- constants ----------------
  const SERVICES = {
    plumbing: "drop", electrical: "bolt", ac: "snow", appliances: "washer", carpentry: "saw", aluminum: "window",
    painting: "roller", tiling: "grid", gypsum: "ceiling", plastering: "trowel", insulation: "umbrella", demolition: "box", cleaning: "broom",
  };
  const CORE = ["plumbing", "electrical", "ac", "appliances", "carpentry", "aluminum"];
  const HOME_FIX = ["painting", "tiling", "gypsum", "plastering", "insulation", "demolition"];
  const GROUPS = [["grp_repairs", CORE], ["grp_home_fix", HOME_FIX], ["grp_clean", ["cleaning"]]];
  // inspections are priced outside the app, and cleaning has no defect to come back for: neither carries the 30-day guarantee
  const noGuarantee = (r) => r.quote_only || r.service === "cleaning";
  // The most requested jobs, shown as one-tap shortcuts on the customer home
  const POPULAR = ["معاينة سباكة", "معاينة كهرباء", "معاينة نجارة", "تسليك حوض أو بالوعة", "صيانة وتنظيف تكييف", "كشف عطل أو ماس كهربائي", "تغيير حنفية أو خلاط", "شحن فريون التكييف", "كشف وإصلاح تسريب مياه", "تغيير كالون", "تغيير مفتاح أو بريزة"];
  // Everyday words people use for each trade, so the search understands them
  const SVC_WORDS = {
    plumbing: "مياه ميه مية سباك سباكة حنفيه خلاط سيفون بالوعه حوض تسريب تسرب محبس موتور سخان مواسير صرف انسداد مسدود تسليك فلتر",
    electrical: "كهرباء كهربا كهربائي نور لمبه اضاءه نجفه فيشه بريزه مفتاح قاطع لوحه ماس شفاط سلك فصل",
    ac: "تكييف تكيف مكيف فريون تبريد يبرد ساقع حر سبليت",
    appliances: "اجهزه جهاز غساله غسالات ثلاجه تلاجه فريزر ديب سخان بوتاجاز فرن ميكروويف مايكرويف غساله اطباق صحون بايظه عطلانه",
    carpentry: "نجار نجاره باب ابواب كالون قفل دولاب مطبخ ضلفه مفصله خشب اثاث سرير",
    aluminum: "الوميتال المونيوم شباك شبابيك بكر سلك منخل زجاج ازاز",
    painting: "دهان دهانات نقاش نقاشه حائط حيطه رطوبه شرخ شروخ",
    tiling: "سيراميك بورسلين بلاط بلاطه وزره فواصل ارضيه",
    gypsum: "جبس جبسن سقف معلق",
    plastering: "محاره لياسه حائط شرخ",
    insulation: "عزل سطح تسريب رشح نش مياه سقف",
    demolition: "تعتيل تعتيله شيل نقل تنزيل تطليع تشوين شكاير عمال عامل يوميه رفع اسمنت رمل طوب",
    cleaning: "نظافه تنضيف تنظيف منظف غسيل مسح كنس تلميع شقه شقق فيلا فلل عامله نظافه",
  };
  const STATUS_CLS = { open: "amber", assigned: "blue", on_the_way: "blue", arrived: "blue", working: "blue", review: "violet", done: "ok", cancelled: "red" };
  const JOB_FLOW = ["assigned", "on_the_way", "arrived", "working", "review", "done"];
  const NEXT_STEP = { assigned: "arrived", on_the_way: "arrived", arrived: "working", working: "review" };
  // inspection only (plumbing, electrical): a fixed fee, the repair price is agreed outside the app; the visit itself closes the request
  const nextStep = (r) => (r.quote_only && r.status === "arrived" ? "done" : NEXT_STEP[r.status]);
  const quoteCard = (role, fee) => `<div class="card quote-card"><div class="quote-top"><div class="quote-ic">${ic("search")}</div><div class="grow"><b>${t(role === "tech" ? "q_tech_t" : "q_card_t")}</b><div class="small">${t(role === "tech" ? "q_tech_s" : "q_card_s")}</div></div></div><div class="quote-fee"><span>${t("q_fee")}</span><b>${money(fee)}</b></div></div>`;
  const LIVE = ["assigned", "on_the_way", "arrived"];
  const CHAT_OPEN = ["assigned", "on_the_way", "arrived", "working", "review"];
  const WHENS = ["today", "now", "tomorrow"];
  const SLOTS = ["any", "morning", "noon", "evening"];
  const SLOT_END = { any: 21, morning: 12, noon: 16, evening: 21 };   // hour each slot ends
  const slotOpen = (k, w) => w !== "today" || new Date().getHours() < SLOT_END[k] - 1;
  const todayOver = () => new Date().getHours() >= 20;
  // "today" and "tomorrow" were chosen on the day of the request, so later they turn into the real date
  const whenDay = (r) => {
    const key = "when_" + r.when_text, made = new Date(r.created_at || NaN);
    if (isNaN(+made)) return t(key);
    if (r.when_text === "now" && Date.now() - +made < 12 * 3600e3 && !r.done_at) return t(key);
    const day = (d, add = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);
    let visit = day(made, r.when_text === "tomorrow" ? 1 : 0);
    const again = new Date(r.search_started_at || NaN);
    if (!isNaN(+again) && +day(again) > +visit) visit = day(again);      // searched again on a later day
    const now = new Date();
    if (+visit === +day(now)) return t("when_today");
    if (+visit === +day(now, 1)) return t("when_tomorrow");
    return fmtDate(visit);
  };
  const whenText = (r) => whenDay(r) + (r.time_slot && r.time_slot !== "any" && r.when_text !== "now" ? " • " + t("slot_" + r.time_slot) : "");
  // the most a technician may ask: the real price + a percentage, kept between a minimum and a maximum amount
  const offerCap = (base) => Math.round((base + Math.min(Math.max(base * Number(S.settings.max_offer_up_pct ?? 50) / 100, Number(S.settings.max_offer_min ?? 150)), Number(S.settings.max_offer_add ?? 1000))) / 10) * 10;
  const sameArea = (r, p) => (r.city && p.city ? r.city === p.city : (() => { const k = distanceKm(p.lat, p.lng, r.lat, r.lng); return k == null || k <= 25; })());
  const SEARCH_SEC = 600;          // customer search window
  const OFFER_SEC = 180;           // each offer stays open 3 minutes
  const REVIEW_SEC = 48 * 3600;    // fallback auto-approval window after "work finished"
  const reviewSec = (r) => (Number(r.review_hours) || 48) * 3600;   // each job has its own window
  const GUARANTEE_DAYS = 30;
  const TRACK_MS = 5000;           // live position every 5 seconds
  const TRAFFIC = 1.35;            // Cairo traffic factor on OSRM durations
  const CAIRO = [30.0444, 31.2357];
  // Base map: Google Maps (official Map Tiles API) when a key is set, otherwise free fallbacks.
  const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const OSRM = "https://router.project-osrm.org/route/v1/driving/";
  const APP_URL = location.origin + location.pathname;

  const S = {
    session: null, profile: null, jobTypes: [], suppliers: null,
    settings: { commission_pct: 10, discount_pct: 10, min_offer_pct: 90, referral_reward: 50 },
    channels: [], timers: [], maps: [], rafs: [],
    geoWatch: null, lastGeoSave: 0, lastLoc: null,
    track: { ch: null, reqId: null, lastSend: 0 },
  };

  // ---------------- helpers ----------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = () => $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString(LANG === "ar" ? "ar-EG" : "en-US");
  const money = (n) => LANG === "ar" ? `${num(Math.round(Number(n || 0)))} ${t("currency")}` : `${t("currency")} ${num(Math.round(Number(n || 0)))}`;
  const svcName = (k) => t("svc_" + k);
  const svcIcon = (k, cls = "") => `<div class="${cls} svc-${k}">${ic(SERVICES[k] || "tools")}</div>`;
  const badge = (st) => `<span class="badge ${STATUS_CLS[st] || ""}">${t("st_" + st)}</span>`;
  const stars = (avg, n) => `<span class="stars">★</span> ${num(Number(avg || 0).toFixed(1))} <span class="muted small">(${num(n || 0)})</span>`;
  const initial = (name) => esc((name || "?").trim().charAt(0));
  const avatar = (p, cls = "") => p && p.avatar_url
    ? `<div class="avatar ${cls}"><img src="${esc(p.avatar_url)}" alt=""/></div>`
    : `<div class="avatar ${cls}">${initial(p && p.full_name)}</div>`;
  const verifiedTag = (p) => p && p.role === "technician" && p.status === "approved"
    ? `<span class="verified" title="${t("verified_sub")}">${ic("check")}${t("verified")}</span>` : "";
  const firstName = (n) => esc(String(n || "").trim().split(" ")[0]);
  const minutesAgo = (d) => (Date.now() - new Date(d).getTime()) / 60000;
  const fmtDate = (d) => new Date(d).toLocaleDateString(LANG === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const fmtTime = (d) => new Date(d).toLocaleTimeString(LANG === "ar" ? "ar-EG" : "en-GB", { hour: "numeric", minute: "2-digit" });
  const arCount = (n, one, two, few) => { n = Math.abs(Math.round(Number(n) || 0)); return n === 2 ? two : n >= 3 && n <= 10 ? few : one; };
  const minW = (n) => (LANG === "ar" ? arCount(n, "دقيقة", "دقيقة", "دقائق") : t("minutes"));
  const hrW = (n) => (LANG === "ar" ? arCount(n, "ساعة", "ساعة", "ساعات") : "h");
  // Arabic counted phrase: [one, two, few (3-10), many (11+)]; {n} is replaced by the number
  const AR_CNT = {
    years: ["سنة واحدة", "سنتان", "{n} سنوات", "{n} سنة"],
    offers: ["عرض واحد", "عرضان", "{n} عروض", "{n} عرضًا"],
    techs: ["فني واحد متاح", "فنيان متاحان", "{n} فنيين متاحين", "{n} فنيًا متاحًا"],
    days: ["يوم واحد", "يومين", "{n} أيام", "{n} يومًا"],
    more: ["طلب آخر", "طلبان آخران", "{n} طلبات أخرى", "{n} طلبًا آخر"],
    reqs: ["طلب واحد", "طلبان", "{n} طلبات", "{n} طلبًا"],
    items: ["بند واحد", "بندان", "{n} بنود", "{n} بندًا"],
    done: ["طلب واحد مكتمل", "طلبان مكتملان", "{n} طلبات مكتملة", "{n} طلبًا مكتملًا"],
    devices: ["جهاز واحد", "جهازان", "{n} أجهزة", "{n} جهازًا"],
    cancels: ["ألغى مرة واحدة بعد الاتفاق", "ألغى مرتين بعد الاتفاق", "ألغى {n} مرات بعد الاتفاق", "ألغى {n} مرة بعد الاتفاق"],
  };
  const cnt = (key, n) => { n = Math.round(Number(n) || 0); const f = AR_CNT[key]; const w = n === 1 ? f[0] : n === 2 ? f[1] : n >= 3 && n <= 10 ? f[2] : f[3]; return w.replace("{n}", num(n)); };
  const tc = (k, key, n) => (LANG === "ar" ? t(k, { c: cnt(key, n) }) : t(k, { n: num(n) }));
  const timeAgo = (d) => {
    const m = Math.floor(minutesAgo(d));
    if (m < 1) return t("now");
    if (m < 60) return t("ago_m", { n: num(m), u: minW(m) });
    const h = Math.floor(m / 60);
    if (h < 24) return t("ago_h", { n: num(h), u: hrW(h) });
    return fmtDate(d);
  };
  const digits = (str) => LANG === "ar" ? String(str).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(str);
  const fmtClock = (ms) => {
    let s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600); s -= h * 3600;
    const mm = Math.floor(s / 60), ss = s % 60;
    const str = h ? `${h}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${mm}:${String(ss).padStart(2, "0")}`;
    return digits(str);
  };
  const fmtHrs = (ms) => { const h = Math.ceil(Math.max(0, ms) / 3600000); return h > 1 ? t("in_hours", { n: num(h), u: hrW(h) }) : t("in_hour_less"); };
  const fmtSec = (ms) => `${num(Math.max(0, Math.ceil(ms / 1000)))}${t("sec")}`;
  const fmtDist = (km) => km < 1 ? t("dist_m", { n: num(Math.max(10, Math.round(km * 1000 / 10) * 10)) }) : t("dist_km", { n: num(km.toFixed(1)) });
  const phoneToEmail = (p) => `${p}@sanay3y.app`;
  const normPhone = (p) => {
    let d = String(p || "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d]/g, "");
    d = d.replace(/^0020/, "0").replace(/^20(?=1\d{9}$)/, "0");
    if (/^1\d{9}$/.test(d)) d = "0" + d;
    return d;
  };
  function distanceKm(a1, o1, a2, o2) {
    if ([a1, o1, a2, o2].some((v) => v == null)) return null;
    const R = 6371, toR = (x) => (x * Math.PI) / 180;
    const dA = toR(a2 - a1), dO = toR(o2 - o1);
    const h = Math.sin(dA / 2) ** 2 + Math.cos(toR(a1)) * Math.cos(toR(a2)) * Math.sin(dO / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const dKm = (a, b) => distanceKm(a[0], a[1], b[0], b[1]);
  function bearing(a, b) {
    const toR = (x) => (x * Math.PI) / 180, toD = (x) => (x * 180) / Math.PI;
    const y = Math.sin(toR(b[1] - a[1])) * Math.cos(toR(b[0]));
    const x = Math.cos(toR(a[0])) * Math.sin(toR(b[0])) - Math.sin(toR(a[0])) * Math.cos(toR(b[0])) * Math.cos(toR(b[1] - a[1]));
    return (toD(Math.atan2(y, x)) + 360) % 360;
  }

  let toastTimer;
  function toast(msg, isErr = false) {
    const el = $("#toast");
    el.textContent = msg;
    el.className = "toast" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3500);
  }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); setTimeout(() => { o.frequency.value = 1180; }, 150);
      setTimeout(() => { o.stop(); ctx.close(); }, 320);
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    } catch (e) { /* ignore */ }
  }
  // the customer's video of the problem is private: open it with a link that works for one hour
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest && ev.target.closest(".vid"); if (!b) return;
    ev.preventDefault();
    const w = window.open("", "_blank");
    const { data, error } = await sb.storage.from("videos").createSignedUrl(b.dataset.p, 3600);
    if (error || !data) { if (w) w.close(); toast(t("video_open_err"), true); return; }
    if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
  });
  // guarantee claim on a finished job: status for both sides, and the next step each side can take
  const W_STEP = { open: ["w_open", "amber"], scheduled: ["w_scheduled", "ok"], fixed: ["w_fixed", "ok"], escalated: ["w_escalated", "violet"], closed: ["w_closed", ""] };
  async function mountClaim(el, requestId, role) {
    if (!el) return;
    const { data } = await sb.from("reports").select("id,status,body,visit_text").eq("request_id", requestId).eq("kind", "warranty").order("created_at", { ascending: false }).limit(1);
    const c = data && data[0];
    if ($("#claim")) $("#claim").classList.toggle("hidden", !!c && c.status !== "closed");
    if (!c) { el.innerHTML = ""; return; }
    el.classList.remove("hidden");
    const [k, tone] = W_STEP[c.status] || W_STEP.open;
    const techCan = role === "tech" && ["open", "scheduled", "escalated"].includes(c.status);
    el.innerHTML = `${role === "tech" ? `<div class="row"><div class="grow"><b>${t("w_tech_title")}</b><div class="muted small">${t("w_tech_rule")}</div></div></div>` : ""}
      <div style="margin-top:10px"><span class="badge ${tone}">${t(k)}</span></div>
      <div style="margin-top:8px">«${esc(c.body)}»</div>
      ${c.visit_text && c.status !== "closed" ? `<div class="small" style="margin-top:6px;font-weight:700;color:#0A7F58">${t("w_visit", { d: esc(c.visit_text) })}</div>` : ""}
      ${role === "customer" && c.status === "open" ? `<div class="muted small" style="margin-top:6px">${t("w_open_sub")}</div>` : ""}
      ${role === "customer" && c.status === "escalated" ? `<div class="muted small" style="margin-top:6px">${t("w_escalated_sub")}</div>` : ""}
      ${techCan ? `<div class="muted small" style="margin-top:8px">${t("w_tech_sub")}</div>
        <input id="wWhen" maxlength="120" placeholder="${t("w_when_ph")}" />
        <button class="btn light" id="wSched">${t("w_set_visit")}</button>
        <button class="btn ok" id="wFixed">${t("w_mark_fixed")}</button>` : ""}
      ${role === "customer" && c.status === "fixed" ? `<div class="muted small" style="margin-top:8px">${t("w_confirm_q")}</div>
        <button class="btn ok" id="wYes">${t("w_ok")}</button><button class="btn link" id="wNo">${t("w_not_ok")}</button>` : ""}`;
    const call = (btn, fn, args) => run(btn, async () => { const { error } = await sb.rpc(fn, args); if (error) throw error; await mountClaim(el, requestId, role); });
    if ($("#wSched")) $("#wSched").onclick = (e) => { const w = $("#wWhen").value.trim(); if (!w) { $("#wWhen").focus(); return; } call(e.currentTarget, "warranty_schedule", { p_report: c.id, p_when: w }); };
    if ($("#wFixed")) $("#wFixed").onclick = (e) => call(e.currentTarget, "warranty_fixed", { p_report: c.id });
    if ($("#wYes")) $("#wYes").onclick = (e) => call(e.currentTarget, "warranty_confirm", { p_report: c.id, p_ok: true });
    if ($("#wNo")) $("#wNo").onclick = (e) => call(e.currentTarget, "warranty_confirm", { p_report: c.id, p_ok: false });
  }
  function errMsg(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    let x;
    if (/Invalid login/i.test(m)) return t("e_login");
    if (/already registered|already exists/i.test(m)) return t("e_exists");
    if (/Password should be/i.test(m)) return t("e_pw");
    if (/offers_one_pending|duplicate key.*offer/i.test(m)) return t("e_dup_offer");
    if (/OFFER_EXPIRED/.test(m)) return t("e_expired");
    if (/MEDIA_REQUIRED/.test(m)) return t("e_media");
    if (/AREA_UNAVAILABLE/.test(m)) return t("e_area_na");
    if (/WARRANTY_OPEN|reports_one_open_warranty/.test(m)) return t("e_w_open");
    if (/WARRANTY_ENDED/.test(m)) return t("e_w_ended");
    if (/NO_ACCOUNT/.test(m)) return t("rst_none");
    if (/TOO_MANY/.test(m)) return t("e_too_many");
    if (/WORK_PHOTOS/.test(m)) return t("e_work", { n: num(3) });
    if ((x = m.match(/PRICE_TOO_LOW:(\d+)/))) return t("e_low", { n: money(x[1]) });
    if ((x = m.match(/PRICE_ABOVE_MARKET:(\d+)/))) return t("e_high", { n: money(x[1]) });
    if (/TECH_BALANCE/.test(m)) return t("e_tech_bal");
    if (/PARTS_PENDING/.test(m)) return t("e_parts_pending");
    if ((x = m.match(/QTY_RANGE:(\d+)/))) return t("qty_e_range", { n: num(x[1]) });
    if (/QTY_PENDING/.test(m)) return t("qty_gate");
    if (/SCOPE_REASON/.test(m)) return t("scope_e_reason");
    if (/AGREE_PENDING/.test(m)) return t("e_agree_pending");
    if (/ARRIVE_FIRST/.test(m)) return t("e_arrive_first");
    if (/TOO_FAR/.test(m)) return t("e_too_far");
    if (/SCOPE_LINES/.test(m)) return t("e_scope_lines");
    if (/CANNOT_CANCEL/.test(m)) return t("e_cannot_cancel");
    if (/ACTIVE_JOB/.test(m)) return t("e_active_job");
    if (/NOT_ALLOWED|BAD_STATUS|row-level security/i.test(m)) return t("e_not_allowed");
    if (/REQUEST_CLOSED|OFFER_UNAVAILABLE|OFFER_NOT_FOUND/.test(m)) return t("e_closed");
    if (/PROMO_INVALID/.test(m)) return t("promo_invalid");
    if (/PROMO_USED/.test(m)) return t("promo_used");
    if (/JOB_/.test(m)) return t("e_job");
    if (/Failed to fetch|NetworkError/i.test(m)) return t("e_net");
    return m;
  }
  async function run(btn, fn) {
    if (btn) btn.disabled = true;
    try { await fn(); } catch (e) { console.error(e); toast(errMsg(e), true); }
    finally { if (btn) btn.disabled = false; }
  }
  function cleanup() {
    S.channels.forEach((c) => sb.removeChannel(c)); S.channels = [];
    S.timers.forEach((x) => clearInterval(x)); S.timers = [];
    S.rafs.forEach((x) => cancelAnimationFrame(x)); S.rafs = [];
    S.maps.forEach((m) => m.remove()); S.maps = [];
    if (S.viewGeo != null) { navigator.geolocation.clearWatch(S.viewGeo); S.viewGeo = null; }
    if (S.wake) { S.wake.release().catch(() => {}); S.wake = null; }
    document.body.classList.remove("nav-mode");
    closeModal();
  }
  function every(ms, fn) { S.timers.push(setInterval(fn, ms)); }
  function listen(name, table, filter, cb, event = "*") {
    const opts = { event, schema: "public", table };
    if (filter) opts.filter = filter;
    const ch = sb.channel(name + "-" + Math.random().toString(36).slice(2)).on("postgres_changes", opts, cb).subscribe();
    S.channels.push(ch);
  }

  // ---------------- countdown engine ----------------
  // Any element with data-deadline (ms epoch) + data-total (ms) is animated every second.
  const RING_C = 2 * Math.PI * 70;
  const ring = (deadline, total, sub, cls = "") => `
    <div class="ring ${cls}" data-deadline="${deadline}" data-total="${total}">
      <svg class="r" viewBox="0 0 160 160"><circle class="track-c" cx="80" cy="80" r="70"/><circle class="prog-c" cx="80" cy="80" r="70" stroke-dasharray="${RING_C}" stroke-dashoffset="0"/></svg>
      <div class="ring-in"><div><div class="cd-time">--:--</div>${sub ? `<div class="cd-sub">${sub}</div>` : ""}</div></div>
    </div>`;
  function tick(onExpire) {
    const now = Date.now();
    let expired = false;
    $$("[data-deadline]").forEach((el) => {
      const left = Number(el.dataset.deadline) - now;
      const total = Number(el.dataset.total) || 1;
      const frac = Math.max(0, Math.min(1, left / total));
      el.classList.toggle("warn", frac <= 0.35 && frac > 0.15);
      el.classList.toggle("danger", frac <= 0.15);
      const tm = $(".cd-time", el);
      if (tm) tm.textContent = tm.classList.contains("hrs") ? fmtHrs(left) : el.classList.contains("sec") ? fmtSec(left) : fmtClock(left);
      const pc = $(".prog-c", el);
      if (pc) pc.setAttribute("stroke-dashoffset", String(RING_C * (1 - frac)));
      const bar = $(".cd-bar", el);
      if (bar) bar.style.width = `${frac * 100}%`;
      if (left <= 0 && !el.dataset.done) { el.dataset.done = "1"; expired = true; }
    });
    if (expired && onExpire) onExpire();
  }
  function startTicker(onExpire) { tick(onExpire); every(1000, () => tick(onExpire)); }

  // ---------------- modal ----------------
  function openModal(html, onBind, cls = "") {
    const root = $("#modal-root");
    root.innerHTML = `<div class="modal-bg"><div class="modal ${cls}"><div class="grab"></div>${html}</div></div>`;
    $(".modal-bg", root).onclick = (e) => { if (e.target.classList.contains("modal-bg")) closeModal(); };
    if (onBind) onBind($(".modal", root));
  }
  function closeModal() { const r = $("#modal-root"); if (r) r.innerHTML = ""; }
  function askText(title, placeholder, okText) {
    return new Promise((resolve) => {
      openModal(`<h3>${esc(title)}</h3><textarea id="m-txt" placeholder="${esc(placeholder || "")}" style="margin-top:10px"></textarea>
        <button class="btn" id="m-ok">${esc(okText || t("send"))}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
        $("#m-ok", m).onclick = () => { const v = $("#m-txt", m).value.trim(); closeModal(); resolve(v || null); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(null); };
      });
    });
  }
  // a short report with up to 3 photos and a clear "what happens next"
  function askReport(title, next) {
    return new Promise((resolve) => {
      const files = [];
      openModal(`<h3>${esc(title)}</h3><textarea id="m-txt" placeholder="${t("problem_ph")}" style="margin-top:10px"></textarea>
        <div class="photos" id="m-prev"><label class="photo-add wide" for="m-ph" style="margin:0">${ic("camera")}<span>${t("add_defect_photo")}</span></label></div>
        <input id="m-ph" type="file" accept="image/*" multiple class="hidden" />
        <div class="next-note">${ic("clock", "xs")} <span>${esc(next)}</span></div>
        <button class="btn" id="m-ok">${t("send")}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
        $("#m-ph", m).onchange = () => {
          files.length = 0; Array.from($("#m-ph", m).files).slice(0, 3).forEach((f) => files.push(f));
          $("#m-prev", m).innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" />`).join("") + `<label class="photo-add" for="m-ph" style="margin:0">${ic("camera")}</label>`;
        };
        $("#m-ok", m).onclick = () => { const v = $("#m-txt", m).value.trim(); if (!v && !files.length) { toast(t("e_report_empty"), true); return; } closeModal(); resolve({ text: v || t("photo_only"), files }); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(null); };
      });
    });
  }
  function confirmBox(title, sub, okText, danger) {
    return new Promise((resolve) => {
      openModal(`<h3>${esc(title)}</h3><div class="muted">${esc(sub || "")}</div>
        <button class="btn ${danger ? "red" : ""}" id="m-ok">${esc(okText || t("ok"))}</button><button class="btn link" id="m-no">${t("back")}</button>`, (m) => {
        $("#m-ok", m).onclick = () => { closeModal(); resolve(true); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(false); };
      });
    });
  }

  // ---------------- files ----------------
  function compress(file, max = 1280, q = 0.75) {
    return new Promise((resolve) => {
      if (!file.type.startsWith("image/")) return resolve(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => resolve(b || file), "image/jpeg", q);
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => resolve(file);
      img.src = URL.createObjectURL(file);
    });
  }
  async function upload(bucket, file, name, max) {
    const blob = await compress(file, max);
    const path = `${S.session.user.id}/${Date.now()}_${name}.jpg`;
    const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return path;
  }
  const publicUrl = (path) => sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
  async function signedUrl(path) {
    if (!path) return null;
    const { data } = await sb.storage.from("private").createSignedUrl(path, 600);
    return data && data.signedUrl;
  }

  // ---------------- base map ----------------
  async function googleSession() {
    const key = CFG.GOOGLE_MAPS_KEY;
    if (!key) return null;
    const lang = LANG === "en" ? "en-US" : "ar-EG";
    const cacheKey = "gm-session-" + lang;
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey) || "null");
      if (c && c.session && Number(c.expiry) * 1000 > Date.now() + 3600e3) return c.session;
    } catch (e) { /* ignore */ }
    if (S.gmPending) return S.gmPending;
    S.gmPending = (async () => {
      const hi = (window.devicePixelRatio || 1) > 1;
      const r = await fetch(`https://tile.googleapis.com/v1/createSession?key=${encodeURIComponent(key)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapType: "roadmap", language: lang, region: "EG", ...(hi ? { scale: "scaleFactor2x", highDpi: true } : {}) }),
      });
      if (!r.ok) throw new Error("google session " + r.status);
      const j = await r.json();
      localStorage.setItem(cacheKey, JSON.stringify({ session: j.session, expiry: j.expiry }));
      return j.session;
    })();
    try { return await S.gmPending; } finally { S.gmPending = null; }
  }
  async function addBaseLayer(m) {
    try {
      const session = await googleSession();
      if (session) {
        const key = encodeURIComponent(CFG.GOOGLE_MAPS_KEY);
        const layer = L.tileLayer(`https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${session}&key=${key}`, { maxZoom: 21, tileSize: 256, attribution: "Google" }).addTo(m);
        let fails = 0;
        layer.on("tileerror", () => { if (++fails === 6) { m.removeLayer(layer); localStorage.removeItem("gm-session-ar-EG"); localStorage.removeItem("gm-session-en-US"); fallbackLayer(m); } });
        // Google requires showing the copyright of what is on screen
        const credit = async () => {
          try {
            const b = m.getBounds();
            const u = `https://tile.googleapis.com/tile/v1/viewport?session=${session}&key=${key}&zoom=${m.getZoom()}&north=${b.getNorth()}&south=${b.getSouth()}&east=${b.getEast()}&west=${b.getWest()}`;
            const j = await (await fetch(u)).json();
            m.attributionControl.setPrefix(`<span class="g-logo">Google</span>${j.copyright ? " " + esc(j.copyright) : ""}`);
          } catch (e) { m.attributionControl.setPrefix(`<span class="g-logo">Google</span>`); }
        };
        let ct = null;
        m.on("moveend", () => { clearTimeout(ct); ct = setTimeout(credit, 600); });
        credit();
        return;
      }
    } catch (e) { console.warn("Google map unavailable, using fallback", e); }
    fallbackLayer(m);
  }
  // Free base maps, tried in order. If one can't load on this phone/network, the next one is used
  // automatically; only if all fail do we show the "open in Google Maps" card.
  const FREE_MAPS = [
    () => CFG.CARTO_KEY ? L.tileLayer(`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CFG.CARTO_KEY)}`, { maxZoom: 19, subdomains: "abcd", attribution: "© OpenStreetMap © CARTO", referrerPolicy: "strict-origin-when-cross-origin" }) : null,
    () => L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: "© OpenStreetMap", referrerPolicy: "strict-origin-when-cross-origin" }),
    () => L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "© Esri, © OpenStreetMap" }),
  ];
  // remember which map works on this device so the next screens open instantly
  function fallbackLayer(m) {
    const box = m.getContainer();
    const saved = Number(localStorage.getItem("mapProvider") || 0);
    const order = [saved, ...FREE_MAPS.map((_, k) => k).filter((k) => k !== saved)].filter((k) => k < FREE_MAPS.length);
    let pos = 0;
    const tryNext = () => {
      while (pos < order.length) {
        const idx = order[pos++];
        const layer = FREE_MAPS[idx]();
        if (!layer) continue;
        let ok = 0, bad = 0, done = false;
        const fail = () => {
          if (done || ok) return;
          done = true; m.removeLayer(layer);
          tryNext();
        };
        layer.on("tileload", () => {
          ok++;
          if (ok === 1) { localStorage.setItem("mapProvider", String(idx)); box.classList.remove("map-failed"); }
        });
        layer.on("tileerror", () => { if (++bad >= 3) fail(); });
        setTimeout(() => { if (!ok) fail(); }, 9000);
        layer.addTo(m);
        return;
      }
      localStorage.removeItem("mapProvider");
      box.classList.add("map-failed");
    };
    tryNext();
  }
  // Google Maps links: a place, or a route between two points
  const gmPlace = (p) => `https://www.google.com/maps/search/?api=1&query=${p[0]},${p[1]}`;
  const gmRoute = (to, from) => `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from[0]},${from[1]}` : ""}&destination=${to[0]},${to[1]}&travelmode=driving`;

  // ---------------- maps & location ----------------
  // opts.gmaps: () => url — adds a "Google Maps" button that opens the same place / route
  function makeMap(el, center, zoom = 14, opts = {}) {
    const { gmaps, ...mapOpts } = opts;
    const m = L.map(el, { zoomControl: false, attributionControl: true, ...mapOpts }).setView(center, zoom);
    m.attributionControl.setPrefix(false);
    addBaseLayer(m);
    const urlFn = gmaps || (() => { const c = m.getCenter(); return gmPlace([c.lat, c.lng]); });
    const open = (e) => { e.preventDefault(); e.stopPropagation(); window.open(urlFn(), "_blank", "noopener"); };
    const btn = L.DomUtil.create("a", "gm-btn", el);
    btn.href = "#"; btn.innerHTML = `${ic("pin", "xs")} ${t("gm_open")}`;
    btn.onclick = open;
    L.DomEvent.disableClickPropagation(btn);
    const fail = L.DomUtil.create("div", "gm-fail", el);
    fail.innerHTML = `<div class="gm-fail-card">${ic("alert", "sm")}<div class="small">${t("gm_fail")}</div><a href="#" class="btn small">${ic("pin", "xs")} ${t("gm_open_long")}</a></div>`;
    $("a", fail).onclick = open;
    L.DomEvent.disableClickPropagation(fail);
    S.maps.push(m);
    setTimeout(() => m.invalidateSize(), 200);
    return m;
  }
  const pinIcon = (iconName, color, cls = "") => L.divIcon({
    html: `<div class="map-pin-ic ${cls}" style="background:${color}">${ic(iconName)}</div>`,
    className: "", iconSize: [40, 40], iconAnchor: [20, 20],
  });
  const carIcon = () => L.divIcon({
    html: `<div class="car-ic"><div class="car-pulse"></div><div class="car-body">${ic("arrow")}</div></div>`,
    className: "", iconSize: [48, 48], iconAnchor: [24, 24],
  });
  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error(t("e_nogps")));
      navigator.geolocation.getCurrentPosition(
        (p) => { S.lastLoc = [p.coords.latitude, p.coords.longitude]; resolve(S.lastLoc); },
        () => reject(new Error(t("e_gps"))),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  }

  // ---------------- live location (technician side) ----------------
  // One global GPS watch. Saves to the DB every 20 s (for matching) and, while a
  // job is live, broadcasts the exact position to the customer every 5 seconds.
  function startSharing() {
    if (S.geoWatch != null || !navigator.geolocation) return;
    S.geoWatch = navigator.geolocation.watchPosition(async (p) => {
      const pos = [p.coords.latitude, p.coords.longitude];
      S.lastLoc = pos;
      const now = Date.now();
      if (S.track.ch && now - S.track.lastSend >= TRACK_MS - 300) {
        S.track.lastSend = now;
        S.track.ch.send({ type: "broadcast", event: "pos", payload: { lat: pos[0], lng: pos[1], ts: now, spd: p.coords.speed, hdg: p.coords.heading } });
      }
      if (now - S.lastGeoSave < 20000) return;
      S.lastGeoSave = now;
      S.profile.lat = pos[0]; S.profile.lng = pos[1];
      await sb.from("profiles").update({ lat: pos[0], lng: pos[1], online: true }).eq("id", S.profile.id);
    }, () => {}, { enableHighAccuracy: true, maximumAge: 3000 });
  }
  function stopSharing() {
    if (S.geoWatch != null) navigator.geolocation.clearWatch(S.geoWatch);
    S.geoWatch = null;
  }
  function startBroadcast(reqId) {
    if (S.track.reqId === reqId && S.track.ch) return;
    stopBroadcast();
    S.track.reqId = reqId;
    S.track.ch = sb.channel("track-" + reqId, { config: { broadcast: { self: false, ack: false } } }).subscribe();
    S.track.lastSend = 0;
    startSharing();
    if (S.lastLoc) setTimeout(() => S.track.ch && S.track.ch.send({ type: "broadcast", event: "pos", payload: { lat: S.lastLoc[0], lng: S.lastLoc[1], ts: Date.now() } }), 800);
    // keep sending even if the phone is not moving (watchPosition only fires on change)
    clearInterval(S.track.beat);
    S.track.beat = setInterval(() => {
      if (S.track.ch && S.lastLoc && Date.now() - S.track.lastSend >= TRACK_MS) {
        S.track.lastSend = Date.now();
        S.track.ch.send({ type: "broadcast", event: "pos", payload: { lat: S.lastLoc[0], lng: S.lastLoc[1], ts: Date.now() } });
      }
    }, TRACK_MS);
  }
  function stopBroadcast() {
    clearInterval(S.track.beat);
    if (S.track.ch) sb.removeChannel(S.track.ch);
    S.track.ch = null; S.track.reqId = null;
  }

  // ---------------- routing (OSRM, free) ----------------
  const routeCache = new Map();
  async function fetchRoute(from, to, steps = false) {
    const key = `${from[0].toFixed(4)},${from[1].toFixed(4)}>${to[0].toFixed(4)},${to[1].toFixed(4)}>${steps}`;
    if (routeCache.has(key)) return routeCache.get(key);
    const url = `${OSRM}${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson${steps ? "&steps=true" : ""}`;
    try {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(url, { signal: ctl.signal });
      clearTimeout(tm);
      const j = await r.json();
      if (j.code !== "Ok" || !j.routes || !j.routes[0]) throw new Error("no route");
      const rt = j.routes[0];
      const out = {
        ok: true, coords: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        distance: rt.distance / 1000, duration: (rt.duration * TRAFFIC) / 60,
        steps: steps ? (rt.legs[0].steps || []) : [], origin: from,
      };
      routeCache.set(key, out);
      return out;
    } catch (e) {
      const d = dKm(from, to);
      return { ok: false, coords: [from, to], distance: d * 1.35, duration: (d * 1.35 / 22) * 60, steps: [], origin: from };
    }
  }
  // remaining distance/time from the current point, using the route's own shape
  function segKm(p, a, b) {
    const k = Math.cos((p[0] * Math.PI) / 180) * 111.32, K = 110.57;
    const ax = (a[1] - p[1]) * k, ay = (a[0] - p[0]) * K, bx = (b[1] - p[1]) * k, by = (b[0] - p[0]) * K;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const tt = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
    const x = ax + tt * dx, y = ay + tt * dy;
    return { d: Math.sqrt(x * x + y * y), t: tt };
  }
  function remaining(route, pos) {
    if (!route) return null;
    const c = route.coords;
    let best = 0, bd = Infinity, bt = 0;
    if (c.length < 2) return { km: dKm(pos, c[0] || pos), min: 1, off: 0, idx: 0 };
    for (let i = 0; i < c.length - 1; i++) { const s = segKm(pos, c[i], c[i + 1]); if (s.d < bd) { bd = s.d; best = i; bt = s.t; } }
    let rest = bd + dKm(c[best], c[best + 1]) * (1 - bt);
    for (let i = best + 1; i < c.length - 1; i++) rest += dKm(c[i], c[i + 1]);
    const ratio = route.distance > 0 ? Math.min(1.2, rest / route.distance) : 1;
    return { km: rest, min: Math.max(1, Math.round(route.duration * ratio)), off: bd, idx: best };
  }
  // smooth marker movement between two GPS fixes
  function glide(marker, to, ms = TRACK_MS - 400) {
    const from = marker.getLatLng();
    const start = performance.now();
    if (marker._glide) cancelAnimationFrame(marker._glide);
    const step = (now) => {
      const k = Math.min(1, (now - start) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      marker.setLatLng([from.lat + (to[0] - from.lat) * e, from.lng + (to[1] - from.lng) * e]);
      if (k < 1) { marker._glide = requestAnimationFrame(step); S.rafs.push(marker._glide); }
    };
    marker._glide = requestAnimationFrame(step);
    S.rafs.push(marker._glide);
  }
  function rotateCar(marker, deg) {
    const el = marker.getElement && marker.getElement();
    const b = el && el.querySelector(".car-body");
    if (b && deg != null && !isNaN(deg)) b.style.transform = `rotate(${deg}deg)`;
  }
  function drawRoute(map, coords, layers) {
    (layers || []).forEach((l) => map.removeLayer(l));
    const casing = L.polyline(coords, { color: "#0B1526", weight: 9, opacity: 0.18, lineCap: "round", lineJoin: "round" }).addTo(map);
    const line = L.polyline(coords, { color: "#0EA371", weight: 5, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(map);
    return [casing, line];
  }

  // ---------------- data ----------------
  // ---------------- technician presence ----------------
  // While the pro has "available" switched on and the app is open, tell the server every 3 minutes.
  // The server turns him unavailable after 20 minutes of silence; reopening the app turns him back on.
  const PRESENCE_MS = 3 * 60 * 1000;
  async function presencePing() {
    const p = S.profile;
    if (!p || p.role !== "technician" || p.status !== "approved" || localStorage.getItem("online") !== "1") return;
    if (document.visibilityState === "hidden") return;
    try {
      const { data } = await sb.from("profiles").select("online").eq("id", p.id).single();
      if (data && data.online) { await sb.rpc("touch_presence"); return; }
      const pos = S.lastLoc || (p.lat != null ? [p.lat, p.lng] : await getPosition());
      await sb.from("profiles").update({ lat: pos[0], lng: pos[1], online: true }).eq("id", p.id);
      p.online = true;
    } catch (e) { /* try again on the next tick */ }
  }
  function startPresence() {
    if (S.presenceTimer) return;
    S.presenceTimer = setInterval(presencePing, PRESENCE_MS);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") presencePing(); });
    presencePing();
  }
  async function signOutHere() {
    await sb.auth.signOut({ scope: "local" }).catch(() => {});   // this device only: the others stay signed in
    try { Object.keys(localStorage).filter((k) => k.startsWith("inwork-auth") || k.startsWith("sb-")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    S.session = null; S.profile = null; stopBroadcast(); stopSharing();
    location.hash = "#/"; router();
  }
  async function loadProfile() {
    const { data, error } = await sb.rpc("my_profile");
    if (error) throw error;
    if (!data || !data.id) throw new Error(t("e_activate"));
    if (data.deleted_at) { S.profile = null; await signOutHere(); return; }
    S.profile = data;
    if (data.role === "technician") startPresence();
  }
  async function loadSettings() {
    const [{ data: j }, { data: s }] = await Promise.all([
      sb.from("job_types").select("*").order("sort"),
      sb.from("settings").select("*").eq("id", 1).single(),
    ]);
    S.jobTypes = (j || []).filter((x) => x.kind !== "finish" && SERVICES[x.service]);
    if (s) S.settings = s;
  }
  async function loadSuppliers() {
    if (S.suppliers) return S.suppliers;
    const [{ data }, { data: br }] = await Promise.all([
      sb.from("suppliers").select("*").eq("active", true).order("sort"),
      sb.from("supplier_branches").select("*").eq("active", true),
    ]);
    S.suppliers = data || [];
    S.branches = br || [];
    return S.suppliers;
  }
  const jobType = (id) => (S.jobTypes || []).find((j) => j.id === id);
  const jtName = (j) => (j ? (LANG === "en" && j.name_en ? j.name_en : j.name_ar) : "");
  // several devices in one visit (e.g. two ACs, each with its own service)
  const reqLines = (r) => (r && Array.isArray(r.lines) && r.lines.length ? r.lines : null);
  const devCount = (n) => (LANG === "ar" ? cnt("devices", n) : `${num(n)} ${n === 1 ? "unit" : "units"}`);
  // several items with their own quantities in one request (e.g. floor tiles + skirting)
  const isItems = (r) => { const ls = reqLines(r); return !!ls && ls.some((l) => l.q != null); };
  const itemCount = (n) => (LANG === "ar" ? cnt("items", n) : `${num(n)} ${n === 1 ? "item" : "items"}`);
  const shortJ = (j) => (j ? jtName(j).replace(/\s*\([^)]*\)\s*/g, " ").trim() : "");
  const jobName = (r) => { const ls = reqLines(r); if (ls && ls.length > 1 && isItems(r)) return ls.length === 2 ? ls.map((l) => shortJ(jobType(l.j))).join(" + ") : t("multi_name", { s: svcName(r.service), c: itemCount(ls.length) }); if (ls && ls.length > 1) return t("multi_name", { s: svcName(r.service), c: devCount(ls.length) }); return jtName(jobType(ls ? ls[0].j : r.job_type_id)) || svcName(r.service); };
  // the job a request is checked against: with several devices, every distinct service's checklist is merged
  const reqJob = (r) => {
    const ls = reqLines(r), j = jobType(r.job_type_id);
    if (!ls || !j) return j;
    const ids = [...new Set(ls.map((l) => l.j))], uniq = (k) => [...new Set(ids.flatMap((id) => (jobType(id) || {})[k] || []))];
    return { ...j, checklist_ar: uniq("checklist_ar"), checklist_en: uniq("checklist_en") };
  };
  const checklist = (j) => (j ? (LANG === "en" && (j.checklist_en || []).length ? j.checklist_en : j.checklist_ar) || [] : []);
  const unitOf = (j) => (j && j.unit) || "job";
  // Per-job wording for what is counted ("قطعة", "جهاز", "بلاطة"...), falling back to the generic unit
  const uLabel = (j) => (j ? (LANG === "en" ? j.unit_en : j.unit_ar) || t("u_" + unitOf(j)) : "");
  const qLabel = (j) => (j ? (LANG === "en" ? j.qty_en : j.qty_ar) || t("qty_" + unitOf(j)) : "");
  const isCount = (j) => ["unit", "point", "day", "trip"].includes(unitOf(j));
  const qtyText = (r) => {
    const j = jobType(r.job_type_id), u = unitOf(j);
    if (reqLines(r)) return isItems(r) ? itemCount(reqLines(r).length) : devCount(reqLines(r).length);
    return u === "job" ? "" : `${num(Number(r.quantity))} ${uLabel(j)}`;
  };
  const jtFactors = (j) => (j && Array.isArray(j.factors) ? j.factors.filter((f) => f && f.k && Array.isArray(f.o)) : []);
  const optIdx = (f, answers) => { const i = Number((answers || {})[f.k]); return Number.isInteger(i) && i >= 0 && i < f.o.length ? i : 0; };
  const factorMult = (j, answers) => Math.min(3, Math.max(0.5, jtFactors(j).reduce((m, f) => m * Number(f.o[optIdx(f, answers)].m || 1), 1)));
  // an amount a chosen option adds to the unit price (e.g. +20 per m² inside a compound), as on the server
  const factorAdd = (j, answers) => jtFactors(j).reduce((s, f) => s + Number(f.o[optIdx(f, answers)].add || 0), 0);
  const unitRate = (j, answers) => Math.round(Number(j.market_price) * factorMult(j, answers) + factorAdd(j, answers));
  // minimum charge: a chosen option may carry its own (e.g. the day rate of the area), as on the server
  const minFor = (j, answers) => { let m = null; for (const f of jtFactors(j)) { const o = f.o[optIdx(f, answers)]; if (o && o.min != null) m = Math.max(m || 0, Number(o.min)); } m = m ?? (Number(j.min_charge) || 0); return Number(j.min_qty) > 0 ? Math.max(m, Number(j.min_qty) * (Number(j.market_price) * factorMult(j, answers) + factorAdd(j, answers))) : m; };
  // the same price whatever day the customer picks; an urgency surcharge applies only if one is set in the settings
  const urgPct = () => Number(S.settings.urgent_pct ?? 0);
  const isUrgent = (j, when) => !!j && j.kind === "repair" && when === "now" && urgPct() > 0;
  // Mirrors the server: (visit fee + unit price x quantity) x description factors (+ urgency for repairs), never below the minimum charge
  const fairMarket = (j, qty, answers, when) => {
    const q = unitOf(j) === "job" ? 1 : qty;
    const base = ((Number(j.base_fee || 0) + Number(j.market_price) * q) * factorMult(j, answers) + factorAdd(j, answers) * q) * (isUrgent(j, when) ? 1 + urgPct() / 100 : 1);
    const mn = minFor(j, answers);
    return { market: Math.round(Math.max(base, mn) / 10) * 10, minApplied: base < mn, min: mn };
  };
  const fText = (o) => (LANG === "en" && o.en ? o.en : o.ar);
  const fQ = (f) => (LANG === "en" && f.q_en ? f.q_en : f.q_ar);
  // the customer's choices in a few words (e.g. "كريستال"), for list rows and headers
  const ansShort = (r) => {
    const ls = reqLines(r);
    if (ls) return ls.length === 1 ? jtFactors(jobType(ls[0].j)).map((f) => fText(f.o[optIdx(f, ls[0].a)])).join(" • ") : "";
    return jtFactors(jobType(r.job_type_id)).map((f) => fText(f.o[optIdx(f, r.answers)])).join(" • ");
  };
  const qtyDesc = (r) => [qtyText(r), ansShort(r)].filter(Boolean).join(" • ");
  const answersHtml = (r) => {
    const ls = reqLines(r);
    if (ls) {
      // the technician sees what each device is worth out of the job value; the customer sees one total only
      const isTech = S.profile && S.profile.role === "technician", total = Number(r.final_price || r.offered_price) || 0, sum = ls.reduce((a, l) => a + (Number(l.p) || 0), 0);
      let left = total;
      const shares = isTech && sum > 0 && total > 0 ? ls.map((l, i) => { const v = i === ls.length - 1 ? left : Math.round((Number(l.p) / sum) * total / 10) * 10; left -= v; return v; }) : null;
      return `<div class="dev-list">${ls.map((l, i) => { const lj = jobType(l.j); const nm = l.q != null ? `${shortJ(lj)}${unitOf(lj) !== "job" ? ` — ${num(Number(l.q))} ${uLabel(lj)}` : ""}` : jtName(lj); return `<div class="dev-row"><span class="dev-n">${num(i + 1)}</span><div class="grow"><b>${esc(nm)}</b><div class="muted xsmall">${jtFactors(lj).filter((f) => !(l.q != null && f.k === "AREA")).map((f) => esc(fText(f.o[optIdx(f, l.a)]))).join(" • ")}</div></div>${shares ? `<b class="dev-p">${money(shares[i])}</b>` : ""}</div>`; }).join("")}</div>`;
    }
    const j = jobType(r.job_type_id), fs = jtFactors(j);
    if (!fs.length) return "";
    return `<div class="ans-list">${fs.map((f) => `<span class="ans"><span class="muted">${esc(fQ(f))}:</span> ${esc(fText(f.o[optIdx(f, r.answers)]))}</span>`).join("")}</div>`;
  };
  // Technician-side earnings view: what makes a job worth taking (never shown to customers)
  // estimated working time for a job: first unit + each extra unit
  const estMinutes = (r) => {
    const ls = reqLines(r);
    if (ls && isItems(r)) { let m = 0; for (const l of ls) { const j = jobType(l.j); if (!j || !j.est_min) return null; const q = unitOf(j) === "job" ? 1 : Math.max(1, Number(l.q) || 1); m += (Number(j.est_min) + Number(j.est_unit_min || 0) * (q - 1)) * factorMult(j, l.a); } return Math.round(m); }
    if (ls) { const seen = new Set(); let m = 0; for (const l of ls) { const j = jobType(l.j); if (!j || !j.est_min) return null; m += (seen.has(l.j) ? Number(j.est_unit_min || j.est_min) : Number(j.est_min)) * factorMult(j, l.a); seen.add(l.j); } return Math.round(m); }
    const j = jobType(r.job_type_id); if (!j || !j.est_min) return null; const q = unitOf(j) === "job" ? 1 : Math.max(1, Number(r.quantity) || 1); return Math.round((Number(j.est_min) + Number(j.est_unit_min || 0) * (q - 1)) * factorMult(j, r.answers)); };
  const fmtDur = (min) => {
    if (min < 60) { const m = Math.max(15, Math.round(min / 5) * 5); return LANG === "ar" ? `${num(m)} ${minW(m)}` : `${m} min`; }
    if (min >= 420) return t("dur_day");
    const h = Math.round(min / 30) / 2, whole = Math.floor(h), half = h % 1 !== 0;
    if (LANG !== "ar") return `${h} h`;
    const base = whole === 1 ? "ساعة" : whole === 2 ? "ساعتان" : `${num(whole)} ساعات`;
    return half ? `${base} ونصف` : base;
  };
  const perHour = (net, min) => (min ? Math.round((net / (min / 60)) / 10) * 10 : null);
  const finishBonus = (price, fee) => Math.min(Math.round((Number(price) || 0) * Number(S.settings.finish_bonus_pct || 0) / 100), fee);
  const techEarn = (r, price, pct) => {
    if (r.quote_only) return quoteCard("tech", price);
    const b = r.price_basis || {}, j = jobType(r.job_type_id), fee = Math.round(price * pct / 100), net = Math.round(price - fee);
    const perks = [];
    if (Number(b.base_fee) > 0) perks.push(["house", t("perk_visit", { n: money(b.base_fee) })]);
    if (reqLines(r)) perks.push(["list", t("perk_devices", { c: isItems(r) ? itemCount(reqLines(r).length) : devCount(reqLines(r).length) })]);
    else if (j && unitOf(j) !== "job" && Number(b.qty) > 1) perks.push(["list", t("perk_units", { q: num(Number(b.qty)), u: uLabel(j) })]);
    if (b.urgent) perks.push(["bolt", t("perk_urgent", { n: num(urgPct()) })]);
    if (!reqLines(r)) { const spec = jtFactors(j).map((f) => f.o[optIdx(f, r.answers)]).filter((o) => Number(o.m) > 1).map(fText); if (spec.length) perks.push(["chart", t("perk_spec", { s: spec.join("، ") })]); }
    const fb = finishBonus(price, fee);
    if (fb > 0 && !["review", "done", "cancelled"].includes(r.status)) perks.unshift(["gift", t("perk_finish", { n: money(fb) })]);
    if (Number(r.finish_bonus) > 0) perks.unshift(["gift", t("perk_finish_got", { n: money(r.finish_bonus) })]);
    perks.push(["cash", t("perk_parts")]);
    if (r.km != null && r.km < 3) perks.push(["pin", t("perk_near")]);
    return `<div class="earn-box">
      <div class="earn-top"><div><div class="small">${t("your_net")}</div><div class="earn-net">${money(net)}</div></div>
        <div class="earn-side"><div>${t("job_value")} <b>${money(price)}</b></div>${pct > 0 ? `<div>${t("app_fee", { n: num(pct) })} <b>${money(fee)}</b></div>` : `<div class="free-tag">${t("free_launch_tag")}</div>`}</div></div>
      ${estMinutes(r) ? `<div class="earn-time">${ic("clock", "xs")} ${t("est_time", { d: fmtDur(estMinutes(r)) })} <b>${t("per_hour", { p: money(perHour(net, estMinutes(r))) })}</b></div>` : ""}
      <div class="perks">${perks.map(([i, x]) => `<span>${ic(i, "xs")} ${x}</span>`).join("")}</div>
    </div>`;
  };
  // the largest job value the wallet can cover in commission
  // launch period: no commission, no wallet, no credit
  const FREE = () => !!S.settings.free_launch;
  const balCovers = (bal) => Math.max(0, Math.floor((Number(bal) || 0) / (Number(S.settings.commission_pct || 10) / 100) / 10) * 10);
  const LOW_BAL_JOB = 300; // warn when the wallet cannot cover a typical small job
  // pricing: the catalogue holds the real market price, which is what the customer pays and the technician earns;
  // the reference "market price" shown struck through is that price raised by the settings percentage
  const shownMarket = (actual) => Math.round(actual * (1 + Number(S.settings.discount_pct || 0) / 100) / 10) * 10;
  const floorPrice = (ap) => Math.ceil(ap * S.settings.min_offer_pct / 100);
  const searchDeadline = (r) => new Date(r.search_started_at || r.created_at).getTime() + SEARCH_SEC * 1000;
  const offerDeadline = (o) => new Date(o.updated_at).getTime() + OFFER_SEC * 1000;
  const guaranteeEnd = (r) => r.done_at && !noGuarantee(r) ? new Date(new Date(r.done_at).getTime() + GUARANTEE_DAYS * 864e5) : null;
  async function profilesMap(ids) {
    ids = [...new Set(ids.filter(Boolean))];
    if (!ids.length) return {};
    const { data } = await sb.from("profiles").select("id,role,status,full_name,rating_avg,rating_count,jobs_count,lat,lng,avatar_url,years_exp,area,services,bio,work_photos,created_at").in("id", ids);
    const map = {};
    (data || []).forEach((p) => (map[p.id] = p));
    return map;
  }

  // ---------------- contacts (numbers stay private until the job is live) ----------------
  async function getContact(reqId, status) {
    if (!["assigned", "on_the_way", "arrived", "working", "review"].includes(status)) return null;
    const { data } = await sb.rpc("get_contact", { p_request: reqId });
    return data || null;
  }
  const callBtn = (phone, label) => phone
    ? `<a class="btn dark small grow" href="tel:${esc(phone)}">${ic("phone", "sm")} ${label}</a>`
    : `<button class="btn dark small grow locked" disabled title="${t("phone_locked")}">${ic("shield", "sm")} ${label}</button>`;
  const PHONE_RX = /(\+?\s*2?0?\s*)?0?1[0-9]([\s.\-]*[0-9]){8,}|[0-9]([\s.\-]*[0-9]){9,}/;
  const hasPhone = (s) => PHONE_RX.test(String(s).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)));

  // ---------------- materials list (written by the technician) ----------------
  const MAT_UNITS = ["pc", "bag", "m", "m2", "l", "kg", "ton", "roll", "box", "can"];
  const MAT_SUGG = {
    plumbing: [["مواسير بي بي آر", "PPR pipes"], ["أكواع وتيهات", "Elbows & tees"], ["محابس", "Valves"], ["مواسير صرف", "Drain pipes"], ["شريط تيفلون", "Teflon tape"], ["خلاط", "Mixer"]],
    electrical: [["سلك 2 مم", "2 mm wire"], ["سلك 3 مم", "3 mm wire"], ["خراطيم", "Conduits"], ["علب", "Boxes"], ["قواطع", "Breakers"], ["مفاتيح وبرايز", "Switches & sockets"]],
    ac: [["مواسير نحاس", "Copper pipes"], ["عزل مواسير", "Pipe insulation"], ["خرطوم صرف", "Drain hose"], ["حامل وحدة خارجية", "Outdoor unit bracket"], ["فريون", "Refrigerant"]],
    carpentry: [["مفصلات", "Hinges"], ["كالون", "Lock"], ["مقابض", "Handles"], ["مجاري أدراج", "Drawer runners"], ["مسامير ومجاري", "Screws & plugs"]],
    aluminum: [["قطاعات ألوميتال", "Aluminium profiles"], ["زجاج", "Glass"], ["بكر", "Rollers"], ["كاوتش", "Seals"], ["سيليكون", "Silicone"]],
    painting: [["سيلر", "Sealer"], ["معجون", "Putty"], ["دهان بلاستيك", "Emulsion paint"], ["صنفرة", "Sandpaper"], ["شريط لاصق", "Masking tape"]],
    plastering: [["أسمنت", "Cement"], ["رمل", "Sand"], ["جير", "Lime"], ["شبك", "Mesh"], ["زوايا", "Corner beads"]],
    tiling: [["سيراميك", "Ceramic tiles"], ["بورسلين", "Porcelain"], ["لاصق سيراميك", "Tile adhesive"], ["روبة", "Grout"], ["أسمنت", "Cement"], ["رمل", "Sand"]],
    gypsum: [["ألواح جبس بورد", "Gypsum boards"], ["قطاعات معدنية", "Metal studs"], ["شريط فواصل", "Joint tape"], ["معجون جبس", "Joint compound"], ["مسامير", "Screws"]],
    insulation: [["لفائف عزل (ممبرين)", "Membrane rolls"], ["عزل أسمنتي", "Cementitious coating"], ["برايمر", "Primer"], ["فوم", "Foam"]],
    demolition: [["شكاير مخلفات", "Rubble bags"], ["نقلة", "Truck load"]],
  };
  const matUnit = (u) => t("mu_" + (MAT_UNITS.includes(u) ? u : "pc"));
  const matList = (r) => (Array.isArray(r.materials) ? r.materials : []);
  const fmtQty = (q) => String(Number(q)).replace(/\.0+$/, "");
  const matText = (r) => `${t("mat_wa_hi")}\n` + matList(r).map((m, i) => `${i + 1}- ${m.name}: ${fmtQty(m.qty)} ${matUnit(m.unit)}${m.note ? ` (${m.note})` : ""}`).join("\n") + `\n\n${t("mat_wa_foot")}`;
  const partsTotal = (r) => Math.round(matList(r).reduce((a, m) => a + Number(m.price || 0) * Number(m.qty || 0), 0));
  const partsFee = (r) => (matList(r).length ? Number(r.parts_fee || 0) : 0);
  const partsDue = (r) => (r.parts_mode === "tech" ? Number(r.parts_total ?? partsTotal(r)) + partsFee(r) : 0);
  const feeMax = (tot) => Math.min(500, Math.max(100, Math.round((tot * 0.25) / 10) * 10));
  const feeSuggest = (tot) => Math.min(300, Math.max(50, Math.round((tot * 0.15) / 10) * 10));

  function materialsCard(r, role) {
    if (noGuarantee(r)) return "";
    const items = matList(r), tot = partsTotal(r), fee = partsFee(r), withFee = tot + fee, open = ["assigned", "on_the_way", "arrived", "working", "review"].includes(r.status);
    // the customer sees one price per part with the trip already inside it, so the list adds up to one total
    const k = role === "customer" && tot > 0 ? withFee / tot : 1;
    const shownTot = role === "customer" ? withFee : tot;
    const canEdit = role === "tech" && open;
    if (role === "customer" && !items.length) return `<div class="card mat-card empty-mat"><div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><h3>${t("mat_title")}</h3><div class="muted small">${t("mat_wait_cust")}</div></div></div></div>`;
    const choice = r.parts_mode === "tech"
      ? `<div class="parts-done ok">${ic("check", "sm")}<div class="grow"><b>${t(role === "tech" ? "parts_tech_yes_t" : "parts_tech_yes", { n: money(withFee) })}</b><div class="xsmall">${t("parts_pay_note")}</div></div>${role === "customer" && open ? `<button class="link-btn" id="partsChange">${t("parts_change")}</button>` : ""}</div>`
      : r.parts_mode === "self"
        ? `<div class="parts-done">${ic("store", "sm")}<div class="grow"><b>${t(role === "tech" ? "parts_self_t" : "parts_self")}</b>${role === "customer" ? `<div class="xsmall">${t("parts_self_sub")}</div>` : `<div class="xsmall">${t("parts_self_t_sub")}</div>`}</div>${role === "customer" && open ? `<button class="link-btn" id="partsChange">${t("parts_change")}</button>` : ""}</div>
          ${role === "customer" && open ? `<div class="eta-pick"><div class="small" style="font-weight:600">${t("parts_eta_q")}</div>
            <div class="chips">${["eta_1h", "eta_2h", "eta_eve", "eta_tmr"].map((k) => `<button class="chip parts-eta" data-k="${k}">${t(k)}</button>`).join("")}</div></div>` : ""}`
        : role === "customer" && open
          ? `<div class="parts-ask"><div class="small" style="font-weight:600;margin-bottom:8px">${t("parts_who")}</div>
              <button class="btn ok" id="partsTech">${t("parts_by_tech", { n: money(withFee) })}</button>
<button class="btn light" id="partsSelf">${ic("store", "sm")} ${t("parts_by_me")}</button></div>`
          : role === "tech" && items.length ? `<div class="parts-done wait">${ic("clock", "sm")}<b class="grow">${t("parts_waiting")}</b></div>` : "";
    return `<div class="card mat-card">
      <div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><h3>${t("mat_title")}</h3><div class="muted small">${items.length ? (r.materials_at ? t("mat_updated", { t: timeAgo(r.materials_at) }) : "") : t("mat_empty_tech")}</div></div>
        ${canEdit ? `<button class="btn small light" id="matEdit" style="width:auto;margin:0">${ic(items.length ? "edit" : "plus", "xs")} ${t(items.length ? "mat_edit" : "mat_add")}</button>` : ""}</div>
      ${items.length ? `<div class="mat-rows">${items.map((m, i) => `<div class="mat-row"><span class="mat-n">${num(i + 1)}</span><div class="grow"><div>${esc(m.name)}</div><div class="muted xsmall">${num(fmtQty(m.qty))} ${matUnit(m.unit)}${m.note ? ` • ${esc(m.note)}` : ""}</div></div><div class="mat-q"><b>${Number(m.price) > 0 ? money(Math.round(Number(m.price) * Number(m.qty) * k)) : "—"}</b></div></div>`).join("")}
        <div class="mat-row mat-total"><span class="grow">${t("parts_total")}</span><b>${money(shownTot)}</b></div>
        ${fee && role === "tech" ? `<div class="mat-row mat-fee"><div class="grow"><div>${t("fee_line")}</div><div class="muted xsmall">${t(role === "tech" ? "fee_line_sub_t" : "fee_line_sub")}</div></div><b class="mat-q">${money(fee)}</b></div>` : ""}</div>` : ""}
      ${choice}
    </div>`;
  }
  // ---------------- real scope: set by the technician at the inspection, approved by the customer ----------------
  const QTY_OPEN = ["assigned", "on_the_way", "arrived"];
  const qtyGate = (r) => (!!r.qty_unsure && r.qty_status !== "approved") || r.qty_status === "pending";
  const levelMult = (l) => (l === 3 ? Number(S.settings.scope_mult_3 ?? 2.5) : l === 2 ? Number(S.settings.scope_mult_2 ?? 1.5) : 1);
  const qtyHead = (title, sub, icon = "list") => `<div class="row"><div class="li-ic" style="background:#E7F7EF;color:#0A7C55">${ic(icon)}</div><div class="grow"><h3>${title}</h3>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></div>`;
  function scopeSummary(r) {
    const jid = Number(r.scope_job || r.job_type_id), j = jobType(jid), rows = [];
    if (r.scope_job && jid !== Number(r.job_type_id)) rows.push(`${t("scope_item")}: <b>${esc(jtName(j))}</b>`);
    if (Number(r.scope_level) > 1) rows.push(`${t("scope_level")}: <b>${t("scope_l" + r.scope_level)}</b>`);
    if (!reqLines(r) && unitOf(j) !== "job") rows.push(`${t("qty_measured")}: <b>${num(Number(r.qty_proposed))} ${esc(uLabel(j))}</b>`);
    return `<div class="small" style="margin-top:8px;line-height:1.9">${rows.join("<br>")}</div>${r.scope_reason ? `<div class="small" style="background:#F6F8FB;border-radius:10px;padding:10px;margin-top:6px">«${esc(r.scope_reason)}»</div>` : ""}`;
  }
  function qtyCard(r, role) {
    if (r.quote_only) return "";
    if (r.qty_status === "rejected" || r.inspection_only) return "";
    const changedScope = Number(r.scope_mult) > 1 || (r.scope_job && Number(r.scope_job) !== Number(r.job_type_id)) || r.scope_orig_price;
    if (r.qty_status === "approved") return role === "tech" || changedScope ? `<div class="card">${qtyHead(t("scope_approved_t"), t("scope_new_price", { p: money(r.final_price) }))}${scopeSummary(r)}</div>` : "";
    if (!QTY_OPEN.includes(r.status)) return "";
    if (role !== "tech") {
      if (r.qty_status !== "pending") return "";
      const fee = Number(r.inspection_fee ?? S.settings.inspection_fee ?? 150);
      return `<div class="card review-card hot">${qtyHead(t("scope_ask_t"), t("qty_ask_sub"))}${scopeSummary(r)}
        <div class="row" style="gap:10px;margin-top:12px">
          <div class="grow center" style="background:#F6F8FB;border-radius:12px;padding:12px"><div class="price-lg muted" style="text-decoration:line-through">${money(r.final_price)}</div><div class="muted xsmall">${t("scope_old_price")}</div></div>
          <div class="grow center" style="background:#F6F8FB;border-radius:12px;padding:12px"><div class="price-lg brand">${money(r.qty_price)}</div><div class="muted xsmall">${t("qty_new_price")}</div></div></div>
        ${r.qty_photo ? `<a href="${esc(r.qty_photo)}" target="_blank" rel="noopener"><img src="${esc(r.qty_photo)}" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;margin-top:10px" /></a>` : ""}
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn ok grow" id="qtyYes">${t("qty_accept")}</button><button class="btn light grow" id="qtyNo">${t("qty_reject")}</button></div>
        <div class="muted xsmall center" style="margin-top:6px">${t("qty_reject_note", { f: money(fee) })}</div></div>`;
    }
    const lines = !!reqLines(r);
    const jobs = S.jobTypes.filter((j) => j.service === r.service && j.active && (!j.is_inspection || j.id === r.job_type_id));
    const cur = Number(r.scope_job || r.job_type_id);
    const form = `<label>${t("scope_level")}</label>
      <div class="seg" id="scLevel">${[1, 2, 3].map((l) => `<button type="button" data-l="${l}" class="${l === Number(r.scope_level || 1) ? "on" : ""}">${t("scope_l" + l)}</button>`).join("")}</div>
      <div class="muted xsmall" id="scLevelSub" style="margin-top:6px"></div>
      ${lines ? "" : `<label>${t("scope_item")}</label><select id="scJob">${jobs.map((j) => `<option value="${j.id}" ${j.id === cur ? "selected" : ""}>${esc(jtName(j))}</option>`).join("")}</select>
      <div id="scQtyBox"><label>${t("qty_measured")}</label><div class="row" style="gap:8px"><input id="qtyIn" type="number" inputmode="decimal" min="1" value="${Number(r.qty_proposed || r.quantity || 1)}" style="text-align:center;font-size:20px;font-weight:800" class="grow" /><b id="scUnit"></b></div></div>`}
      <label>${t("scope_reason")} <span id="scReq"></span></label><textarea id="scReason" maxlength="300" placeholder="${t("scope_reason_ph")}">${esc(r.scope_reason || "")}</textarea>
      <label class="unsure-btn" style="margin-top:10px;cursor:pointer">${ic("camera", "xs")} <span id="qtyPh">${t("scope_photo")}</span><input type="file" accept="image/*" id="qtyFile" hidden /></label>
      <div class="row between" style="background:#F6F8FB;border-radius:12px;padding:12px;margin-top:12px"><span class="muted small">${t("scope_was", { p: money(r.final_price) })}</span><b class="price-lg brand" id="scPrev"></b></div>
      <button class="btn ok" id="qtySend">${t("qty_send")}</button>`;
    if (r.qty_status === "pending") return `<div class="card parts-done wait" style="display:block">${qtyHead(t("qty_wait_t"), t("scope_new_price", { p: money(r.qty_price) }), "clock")}${scopeSummary(r)}
      <details style="margin-top:8px"><summary class="small">${t("qty_edit")}</summary>${form}</details></div>`;
    if (r.qty_unsure) return `<div class="card">${qtyHead(t("qty_set_t"), t("qty_set_sub"))}${form}</div>`;
    return `<details class="card"><summary class="row" style="cursor:pointer">${qtyHead(t("scope_open"), t("scope_open_sub"))}</summary>${qtyHead(t("scope_t"), t("scope_sub"))}${form}</details>`;
  }
  function bindQty(r) {
    let file = null, level = Number(r.scope_level || 1);
    const lines = !!reqLines(r);
    const jid = () => (lines ? Number(r.job_type_id) : Number($("#scJob").value));
    const calc = () => {
      if (!$("#scPrev")) return;
      const j = jobType(jid()), perUnit = !lines && unitOf(j) !== "job", mult = levelMult(level);
      if ($("#scQtyBox")) $("#scQtyBox").style.display = perUnit ? "" : "none";
      if ($("#scUnit")) $("#scUnit").textContent = uLabel(j);
      $("#scLevelSub").textContent = t("scope_l" + level + "_sub", { m: num(mult) });
      const q = perUnit ? Math.max(1, Number($("#qtyIn").value) || 1) : 1;
      const ratio = Number(r.final_price) / (Number(r.app_price) || Number(r.final_price) || 1);
      const act = lines ? Number(r.app_price) * mult : fairMarket(j, q, jid() === Number(r.job_type_id) ? r.answers || {} : {}, r.when_text).market * mult;
      $("#scPrev").textContent = money(Math.round((act * ratio) / 10) * 10);
      $("#scReq").textContent = mult !== 1 || jid() !== Number(r.job_type_id) ? "*" : "";
    };
    $$("#scLevel button").forEach((b) => (b.onclick = () => { level = Number(b.dataset.l); $$("#scLevel button").forEach((x) => x.classList.toggle("on", x === b)); calc(); }));
    if ($("#scJob")) $("#scJob").onchange = calc;
    if ($("#qtyIn")) $("#qtyIn").oninput = calc;
    calc();
    if ($("#qtyFile")) $("#qtyFile").onchange = (e) => { file = e.target.files[0] || null; $("#qtyPh").textContent = file ? t("up_done") : t("scope_photo"); };
    if ($("#qtySend")) $("#qtySend").onclick = (e) => run(e.currentTarget, async () => {
      const j = jobType(jid()), perUnit = !lines && unitOf(j) !== "job";
      const q = perUnit ? Number($("#qtyIn").value) : null;
      if (perUnit && !(q > 0)) throw new Error(t("qty_e"));
      const reason = $("#scReason").value.trim();
      if ((levelMult(level) !== 1 || jid() !== Number(r.job_type_id)) && reason.length < 3) throw new Error(t("scope_e_reason"));
      const photo = file ? publicUrl(await upload("photos", file, "scope")) : null;
      const { error } = await sb.rpc("propose_scope", { p_request: r.id, p_level: level, p_job: lines ? null : jid(), p_qty: q, p_reason: reason || null, p_photo: photo });
      if (error) throw error;
      router();
    });
    const answer = (yes) => (e) => run(e.currentTarget, async () => {
      const fee = Number(r.inspection_fee ?? S.settings.inspection_fee ?? 150);
      if (!yes && !(await confirmBox(t("qty_reject_q"), t("qty_reject_sub", { f: money(fee) }), t("qty_reject")))) return;
      const { error } = await sb.rpc("answer_quantity", { p_request: r.id, p_accept: yes });
      if (error) throw error;
      router();
    });
    if ($("#qtyYes")) $("#qtyYes").onclick = answer(true);
    if ($("#qtyNo")) $("#qtyNo").onclick = answer(false);
  }

  // ---------------- what a price includes, the work agreement, and closing on site ----------------
  function incExcHtml(j) {
    const inc = Array.isArray(j?.includes_ar) ? j.includes_ar : [], exc = Array.isArray(j?.excludes_ar) ? j.excludes_ar : [];
    if (!inc.length && !exc.length) return "";
    return `<div class="inc-exc" style="background:#F6F8FB;border-radius:12px;padding:10px 12px;margin-top:10px;text-align:start">
      ${inc.map((x) => `<div class="small" style="display:flex;gap:8px;margin:4px 0"><span style="color:#0EA371">✓</span><span>${esc(x)}</span></div>`).join("")}
      ${exc.map((x) => `<div class="small muted" style="display:flex;gap:8px;margin:4px 0"><span>✕</span><span>${esc(x)}</span></div>`).join("")}</div>`;
  }
  function agreeSummary(r) {
    const j = jobType(r.job_type_id), lines = !!reqLines(r), mats = matList(r);
    const rows = [[t("agree_item"), esc(jobName(r))]];
    if (Number(r.scope_level) > 1 && r.qty_status === "approved") rows.push([t("scope_level"), t("scope_l" + r.scope_level)]);
    if (!lines && unitOf(j) !== "job") rows.push([t("agree_qty"), `${num(Number(r.quantity))} ${esc(uLabel(j))}`]);
    rows.push([t("agree_price"), money(r.final_price)]);
    if (mats.length) rows.push([t("agree_parts"), `${num(mats.length)} • ${money(partsTotal(r))}`]);
    if (!noGuarantee(r)) rows.push([t("agree_guarantee"), t("agree_guarantee_v")]);
    return `<div style="margin-top:10px">${rows.map(([k, v]) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid #F1F4F8"><span class="muted small">${k}</span><b class="small">${v}</b></div>`).join("")}</div>${lines ? "" : incExcHtml(j)}`;
  }
  function inspectionClosedHtml(r, role) {
    return r.inspection_only ? `<div class="card">${qtyHead(t("insp_" + r.inspection_only), t((role === "tech" ? "insp_tech" : "insp_cust") + (r.service === "cleaning" ? "_cl" : ""), { f: money(r.final_price) }), "check")}</div>` : "";
  }
  function agreeCard(r, role) {
    if (r.quote_only) return "";
    if (r.inspection_only) return "";
    if (r.agreed_at) return (role === "tech" ? r.status === "arrived" : ["arrived", "working"].includes(r.status))
      ? `<div class="card" style="background:#F4FBF7">${qtyHead(t("agree_done_t"), t(role === "tech" ? "agree_done_tech" : "agree_done_cust"), "check")}</div>` : "";
    if (r.status !== "arrived") return "";
    if (role === "tech") {
      const blocked = r.qty_status === "pending" || (r.qty_unsure && r.qty_status !== "approved");
      return `<div class="card ${r.agree_sent_at ? "parts-done wait" : ""}" style="display:block">${qtyHead(t(r.agree_sent_at ? "agree_wait_t" : "agree_t"), t(r.agree_sent_at ? "agree_wait_sub" : "agree_tech_sub"), r.agree_sent_at ? "clock" : "check")}
        ${agreeSummary(r)}${r.agree_sent_at ? "" : `<button class="btn ok" id="agreeSend" ${blocked ? "disabled" : ""}>${t("agree_send")}</button>${blocked ? `<div class="muted xsmall center" style="margin-top:6px">${t("agree_blocked")}</div>` : ""}`}</div>`;
    }
    if (!r.agree_sent_at) return "";
    return `<div class="card review-card hot">${qtyHead(t("agree_t"), t("agree_cust_sub"), "check")}${agreeSummary(r)}
      <button class="btn ok" id="agreeYes">${t("agree_accept")}</button><button class="btn ghost" id="agreeNo">${t("agree_decline")}</button></div>`;
  }
  function bindAgree(r) {
    if ($("#agreeSend")) $("#agreeSend").onclick = (e) => run(e.currentTarget, async () => {
      const { error } = await sb.rpc("send_agreement", { p_request: r.id }); if (error) throw error; router();
    });
    const answer = (yes) => (e) => run(e.currentTarget, async () => {
      const fee = Math.min(Number(r.inspection_fee ?? S.settings.inspection_fee ?? 150), Number(r.final_price) || 150);
      if (!yes && !(await confirmBox(t("agree_decline_q"), t("agree_decline_sub", { f: money(fee) }), t("agree_decline")))) return;
      const { error } = await sb.rpc("answer_agreement", { p_request: r.id, p_accept: yes }); if (error) throw error; router();
    });
    if ($("#agreeYes")) $("#agreeYes").onclick = answer(true);
    if ($("#agreeNo")) $("#agreeNo").onclick = answer(false);
  }

  function bindMaterials(r) {
    const pick = (mode) => (e) => run(e.currentTarget, async () => {
      const { error } = await sb.rpc("choose_parts", { p_request: r.id, p_mode: mode });
      if (error) throw error;
      toast(t(mode === "tech" ? "parts_ok_tech" : "parts_ok_self"));
      router();
    });
    if ($("#partsTech")) $("#partsTech").onclick = pick("tech");
    if ($("#partsSelf")) $("#partsSelf").onclick = pick("self");
    if ($("#partsChange")) $("#partsChange").onclick = pick(r.parts_mode === "tech" ? "self" : "tech");
    if ($("#matEdit")) $("#matEdit").onclick = () => openMaterialsEditor(r);
    $$(".parts-eta").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("messages").insert({ request_id: r.id, sender_id: S.profile.id, body: t("parts_eta_msg", { w: t(b.dataset.k) }) });
      if (error) throw error;
      $$(".parts-eta").forEach((x) => x.classList.toggle("on", x === b));
      toast(t("parts_eta_sent"));
    })));
    $$(".sup-order").forEach((a) => (a.onclick = () => window.open(`https://wa.me/${a.dataset.wa}?text=${encodeURIComponent(matText(r))}`, "_blank")));
    hydrateSuppliers();
  }
  function openMaterialsEditor(r) {
    let rows = matList(r).map((m) => ({ ...m }));
    if (!rows.length) rows.push({ name: "", qty: 1, unit: "pc", note: "" });
    const sugg = (MAT_SUGG[r.service] || []).map(([a, e]) => (LANG === "en" ? e : a));
    const rowHtml = (m, i) => `<div class="me-row" data-i="${i}">
        <input class="me-name" placeholder="${t("mat_item_ph")}" value="${esc(m.name)}" maxlength="80" />
        <div class="row me-sub">
          <input class="me-qty" type="number" inputmode="decimal" min="0" step="any" value="${esc(fmtQty(m.qty))}" />
          <select class="me-unit">${MAT_UNITS.map((u) => `<option value="${u}" ${u === m.unit ? "selected" : ""}>${t("mu_" + u)}</option>`).join("")}</select>
          <input class="me-price" type="number" inputmode="decimal" min="0" step="any" placeholder="${t("mat_price_ph")}" value="${m.price ? esc(String(m.price)) : ""}" />
          <button class="me-del" aria-label="${t("delete")}">${ic("close", "xs")}</button>
        </div>
        <input class="me-note" placeholder="${t("mat_note_ph")}" value="${esc(m.note || "")}" maxlength="120" />
      </div>`;
    const collect = (m) => { rows = $$(".me-row", m).map((el) => ({ name: $(".me-name", el).value.trim(), qty: Number($(".me-qty", el).value) || 1, unit: $(".me-unit", el).value, note: $(".me-note", el).value.trim(), price: Number($(".me-price", el).value) || 0 })); };
    const paint = (m) => {
      $("#meRows", m).innerHTML = rows.map(rowHtml).join("");
      $$(".me-del", m).forEach((b) => (b.onclick = () => { collect(m); rows.splice(Number(b.closest(".me-row").dataset.i), 1); if (!rows.length) rows.push({ name: "", qty: 1, unit: "pc", note: "" }); paint(m); }));
    };
    openModal(`<h3>${t("mat_title")}</h3><div class="muted small">${t("mat_editor_sub")}</div>
      ${sugg.length ? `<div class="chips me-sugg">${sugg.map((x) => `<button class="chip" data-s="${esc(x)}">+ ${esc(x)}</button>`).join("")}</div>` : ""}
      <div id="meRows"></div>
      <button class="btn light small" id="meAdd">${ic("plus", "xs")} ${t("mat_add_row")}</button>
      <div class="me-fee"><label style="margin-top:0">${t("fee_l")}</label>
        <div class="muted xsmall">${t("fee_sub")}</div>
        <input id="meFee" type="number" inputmode="numeric" min="0" step="10" />
        <div class="muted xsmall" id="meFeeHint"></div></div>
      <button class="btn" id="meSave">${t("mat_save")}</button>`, (m) => {
      paint(m);
      let feeTouched = Number(r.parts_fee) > 0;
      const itemsTot = () => { collect(m); return rows.reduce((a, x) => a + (Number(x.price) || 0) * (Number(x.qty) || 0), 0); };
      const feeHint = () => { const tt = itemsTot(); if (!feeTouched) $("#meFee", m).value = tt > 0 ? feeSuggest(tt) : ""; $("#meFeeHint", m).textContent = tt > 0 ? t("fee_hint", { s: money(feeSuggest(tt)), x: money(feeMax(tt)) }) : t("fee_hint0"); };
      $("#meFee", m).value = Number(r.parts_fee) > 0 ? Number(r.parts_fee) : "";
      $("#meFee", m).oninput = () => { feeTouched = true; };
      m.addEventListener("input", (e) => { if (e.target.classList.contains("me-price") || e.target.classList.contains("me-qty")) feeHint(); });
      feeHint();
      $$(".me-sugg .chip", m).forEach((c) => (c.onclick = () => {
        collect(m);
        const empty = rows.findIndex((x) => !x.name);
        if (empty >= 0) rows[empty].name = c.dataset.s; else rows.push({ name: c.dataset.s, qty: 1, unit: "pc", note: "" });
        paint(m);
      }));
      $("#meAdd", m).onclick = () => { collect(m); rows.push({ name: "", qty: 1, unit: "pc", note: "" }); paint(m); const ins = $$(".me-name", m); ins[ins.length - 1].focus(); };
      $("#meSave", m).onclick = (e) => run(e.currentTarget, async () => {
        collect(m);
        const items = rows.filter((x) => x.name);
        const tt = items.reduce((a, x) => a + (Number(x.price) || 0) * (Number(x.qty) || 0), 0);
        const fee = Math.max(0, Math.round(Number($("#meFee", m).value) || 0));
        if (fee > feeMax(tt)) throw new Error(t("fee_too_high", { x: money(feeMax(tt)) }));
        const { error } = await sb.rpc("set_materials", { p_request: r.id, p_items: items, p_fee: fee });
        if (error) throw error;
        closeModal(); toast(t("mat_sent"));
      });
    }, "tall");
  }

  // ---------------- suppliers near the customer ----------------
  // 1) verified branches sorted by distance from the job location
  // 2) live shops around the location from OpenStreetMap
  // 3) one tap to see every nearby shop of that trade on Google Maps
  const SUP_RADIUS_KM = 12;
  const SHOP_TAGS = {
    plumbing: "bathroom_furnishing|hardware|doityourself|plumbing", electrical: "electrical|lighting|hardware",
    ac: "hvac|appliance|electrical", carpentry: "hardware|doityourself|trade|wood|furniture_supplies",
    aluminum: "hardware|doityourself|glaziery|windows", painting: "paint|hardware|doityourself",
    plastering: "trade|doityourself|hardware|building_materials", tiling: "tiles|bathroom_furnishing|flooring|trade",
    gypsum: "trade|doityourself|hardware|building_materials", insulation: "trade|doityourself|paint|hardware",
    demolition: "trade|doityourself|hardware|building_materials", appliances: "appliance|electronics|hardware",
  };
  const GMAPS_Q = {
    plumbing: ["أدوات صحية", "plumbing supplies"], electrical: ["أدوات كهربائية", "electrical supplies"], ac: ["قطع غيار تكييف", "AC spare parts"],
    carpentry: ["أخشاب وخردوات", "wood supplier"], aluminum: ["قطاعات ألوميتال", "aluminium profiles"], painting: ["محل دهانات", "paint store"],
    plastering: ["مواد بناء", "building materials"], tiling: ["معرض سيراميك", "tiles store"], gypsum: ["خامات جبس بورد", "gypsum board supplier"],
    insulation: ["مواد عزل", "waterproofing materials"], demolition: ["مواد بناء", "building materials"], appliances: ["قطع غيار أجهزة منزلية", "appliance spare parts"],
  };
  const osmCache = new Map();
  async function nearbyShops(service, loc) {
    const key = `${service}:${loc[0].toFixed(3)},${loc[1].toFixed(3)}`;
    if (osmCache.has(key)) return osmCache.get(key);
    const q = `[out:json][timeout:12];(nwr["shop"~"^(${SHOP_TAGS[service] || "hardware"})$"]["name"](around:4000,${loc[0]},${loc[1]}););out center 40;`;
    const p = (async () => {
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), signal: ctl.signal });
        clearTimeout(tm);
        const j = await r.json();
        return (j.elements || []).map((e) => {
          const tg = e.tags || {}, la = e.lat ?? (e.center && e.center.lat), lo = e.lon ?? (e.center && e.center.lon);
          return { name: (LANG === "en" && tg["name:en"]) || tg["name:ar"] || tg.name, phone: tg.phone || tg["contact:phone"] || "", lat: la, lng: lo, km: dKm(loc, [la, lo]) };
        }).filter((x) => x.name && x.lat != null).sort((a2, b2) => a2.km - b2.km).slice(0, 5);
      } catch (e) { return []; }
    })();
    osmCache.set(key, p);
    return p;
  }
  const dirUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const kmTag = (km) => `<span class="km-tag">${ic("pin", "xs")} ${t("away_km", { n: km < 1 ? t("dist_m", { n: num(Math.max(50, Math.round(km * 20) * 50)) }) : t("dist_km", { n: num(km.toFixed(1)) }) })}</span>`;
  // shops near the customer: known chains with a branch close by or WhatsApp, live shops from the map, and a Google Maps search
  const nearestBranch = (sp, loc) => { const bs = (S.branches || []).filter((x) => x.supplier_id === sp.id); return loc && bs.length ? bs.map((x) => ({ ...x, km: dKm(loc, [x.lat, x.lng]) })).sort((x, y) => x.km - y.km)[0] : null; };
  function suppliersBlock(service, loc) {
    const nm = (sp) => esc(LANG === "en" && sp.name_en ? sp.name_en : sp.name_ar);
    const note = (sp) => esc(LANG === "en" && sp.note_en ? sp.note_en : sp.note_ar);
    const known = (S.suppliers || []).filter((sp) => (sp.services || []).includes(service))
      .map((sp) => ({ sp, br: nearestBranch(sp, loc) }))
      .filter(({ sp, br }) => sp.whatsapp || (br && br.km <= SUP_RADIUS_KM))
      .sort((x, y) => (x.br ? x.br.km : 99) - (y.br ? y.br.km : 99));
    const gq = GMAPS_Q[service] || GMAPS_Q.plumbing;
    const gUrl = `https://www.google.com/maps/search/${encodeURIComponent(LANG === "en" ? gq[1] : gq[0])}/@${loc[0]},${loc[1]},15z`;
    return `<div class="card suppliers sup-block" data-lat="${loc[0]}" data-lng="${loc[1]}" data-svc="${esc(service)}">
      <div class="row" style="margin-bottom:6px"><div class="li-ic sup-ic">${ic("store")}</div><div class="grow"><h3>${t("suppliers_near")}</h3><div class="muted small">${t("suppliers_near_sub")}</div></div></div>
      <a class="btn light gmaps-shops" target="_blank" rel="noopener" href="${gUrl}">${ic("pin", "sm")} ${t("sup_gmaps", { q: esc(LANG === "en" ? gq[1] : gq[0]) })}</a>
      ${known.map(({ sp, br }) => `
        <div class="sup">
          <div class="grow"><div class="row between"><b>${nm(sp)}</b>${br && br.km <= SUP_RADIUS_KM ? kmTag(br.km) : ""}</div>
            <div class="muted xsmall">${note(sp)}</div></div>
          <div class="sup-actions">
            ${sp.whatsapp ? `<button class="chip-btn wa sup-order" data-wa="${esc(sp.whatsapp)}">${ic("wa", "xs")} ${t("sup_send_list")}</button>` : ""}
            ${br && br.km <= SUP_RADIUS_KM ? `<a class="chip-btn" target="_blank" rel="noopener" href="${dirUrl(br.lat, br.lng)}">${ic("nav", "xs")} ${t("sup_dir")}</a>` : ""}
            ${sp.phone ? `<a class="chip-btn" href="tel:${esc(sp.phone)}">${ic("phone", "xs")} ${t("sup_call")}</a>` : ""}
          </div>
        </div>`).join("")}
      <div class="osm-slot"><div class="muted xsmall" style="padding:8px 2px">${t("sup_searching")}</div></div>
    </div>`;
  }
  // fill the live "shops around you" part of every supplier block on screen
  function hydrateSuppliers() {
    $$(".sup-block[data-lat]").forEach(async (el) => {
      const slot = $(".osm-slot", el);
      if (!slot || slot.dataset.done) return;
      slot.dataset.done = "1";
      const loc = [Number(el.dataset.lat), Number(el.dataset.lng)];
      const shops = await nearbyShops(el.dataset.svc, loc);
      if (!document.body.contains(slot)) return;
      slot.innerHTML = shops.length ? `<div class="hot-h muted xsmall">${t("sup_osm")}</div>` + shops.map((s) => `
        <div class="sup osm">
          <div class="grow"><div class="row between"><b>${esc(s.name)}</b>${kmTag(s.km)}</div>${s.phone ? `<div class="muted xsmall" dir="ltr" style="text-align:start">${esc(s.phone)}</div>` : ""}</div>
          <div class="sup-actions">
            ${s.phone ? `<a class="chip-btn" href="tel:${esc(s.phone)}">${ic("phone", "xs")} ${t("sup_call")}</a>` : ""}
            <a class="chip-btn" target="_blank" rel="noopener" href="${dirUrl(s.lat, s.lng)}">${ic("nav", "xs")} ${t("sup_dir")}</a>
          </div>
        </div>`).join("") : "";
    });
  }
  function checklistBlock(j, interactive) {
    const items = checklist(j);
    if (!items.length) return "";
    return `<div class="checklist">${items.map((x, i) => interactive
      ? `<label class="chk"><input type="checkbox" class="ck" data-i="${i}"/><span class="box">${ic("check")}</span><span>${esc(x)}</span></label>`
      : `<div class="chk ro"><span class="box">${num(i + 1)}</span><span>${esc(x)}</span></div>`).join("")}</div>`;
  }
  const guaranteeChip = () => `<a href="#/help" class="g-chip">${ic("shieldok", "xs")} ${t("guarantee")}</a>`;
  // two steps from acceptance to the end of the work: on the way → work done
  const STEP_OF = { assigned: 0, on_the_way: 0, arrived: 1, working: 1, review: 2, done: 2 };
  const trackStepper = (status, quote, service) => {
    const idx = STEP_OF[status] ?? -1;
    return `<div class="track t3"><div class="bar" style="width:${Math.max(0, idx) * 33.34}%"></div>
      ${t(quote ? "flow_quote" : service === "cleaning" ? "flow_clean" : "flow").map((s, i) => `<div class="st ${i <= idx ? "on" : ""}"><div class="dot">${i <= idx ? ic("check") : ""}</div>${s}</div>`).join("")}
    </div>`;
  };

  // ---------------- layout ----------------
  // which bottom tab owns the current page
  function tabFor(role) {
    const p = (location.hash || "#/").slice(1).split("/").filter(Boolean);
    const a = p[0] || "";
    if (a === "profile" || a === "help") return "#/profile";
    if (role === "customer") {
      if (a === "my" || a === "req" || a === "chat" || a === "receipt") return "#/my";
      if (a === "home") return "#/home";
      return "#/";
    }
    if (role === "technician") {
      if (a === "wallet") return "#/wallet";
      if (a === "myjobs" || a === "nav" || a === "chat" || a === "receipt") return "#/myjobs";
      if (a === "job") return S.jobTab || "#/myjobs";
      return "#/";
    }
    if (role === "admin") return "#/admin/" + (["techs", "topups", "requests"].includes(p[1]) ? p[1] : p[1] ? "more" : "techs");
    return "#/";
  }
  function markTab(href) {
    $$("#bottom-nav a").forEach((a) => { const on = a.dataset.tab === href; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  }
  function setNav() {
    const nav = $("#bottom-nav");
    const top = $("#top-right");
    if (!S.profile || (S.profile.role === "technician" && (S.profile.status !== "approved" || !S.profile.id_front_path))) {
      nav.classList.add("hidden");
      top.innerHTML = `<button class="lang-btn" id="lang">${ic("globe", "sm")} ${t("other")}</button>`;
      $("#lang").onclick = () => setLang(t("otherCode"));
      return;
    }
    const r = S.profile.role;
    let items = [];
    if (r === "customer") items = [["#/", "pin", "nav_home"], ["#/my", "list", "nav_my"], ["#/home", "house", "nav_house"], ["#/profile", "user", "nav_profile"]];
    if (r === "technician") items = [["#/", "radar", "nav_requests"], ["#/myjobs", "chart", "nav_earn"], ...(FREE() ? [] : [["#/wallet", "wallet", "nav_wallet"]]), ["#/profile", "user", "nav_profile"]];
    if (r === "admin") items = [["#/admin/techs", "workers", "nav_techs"], ["#/admin/topups", "cash", "nav_topups"], ["#/admin/requests", "list", "nav_all"], ["#/admin/more", "more", "nav_more"]];
    const tab = tabFor(r);
    nav.innerHTML = items.map(([href, i, k]) => `<a href="${href}" data-tab="${href}" class="${href === tab ? "on" : ""}"${href === tab ? ' aria-current="page"' : ""}>${ic(i)}${t(k)}</a>`).join("");
    nav.classList.remove("hidden");
    if (r === "technician" && !FREE()) top.innerHTML = `<a href="#/wallet" class="top-pill">${ic("wallet", "sm")} ${money(S.profile.wallet_balance)}</a>`;
    else if (r === "customer" && !FREE() && Number(S.profile.credit) > 0) top.innerHTML = `<a href="#/profile" class="top-pill credit">${ic("gift", "sm")} ${money(S.profile.credit)}</a>`;
    else top.innerHTML = "";
  }
  function render(html, flush = false) {
    app().classList.toggle("flush", flush);
    app().innerHTML = html;
    window.scrollTo(0, 0);
    if (html.includes("sup-block")) setTimeout(hydrateSuppliers, 0);
  }
  const backBtn = (href) => `<a href="${href}" class="icon-btn" aria-label="${t("back")}">${ic("back", "rtl-flip")}</a>`;
  const backLink = () => `<button class="icon-btn" onclick="history.length>1?history.back():(location.hash='#/')" aria-label="${t("back")}">${ic("back", "rtl-flip")}</button>`;

  // ---------------- router ----------------
  async function router() {
    cleanup();
    const parts = (location.hash || "#/").slice(1).split("/").filter(Boolean);
    try {
      if (!S.session) {
        S.profile = null; setNav();
        if (!localStorage.getItem("onboarded")) return viewOnboarding();
        return viewAuth();
      }
      if (!S.profile) { await loadProfile(); if (!S.profile) return; }
      setNav();
      const role = S.profile.role;
      if (parts[0] === "profile") return viewProfile();
      if (parts[0] === "help") return viewHelp();
      if (parts[0] === "tech" && parts[1]) return viewTechProfile(parts[1]);
      if (parts[0] === "receipt" && parts[1]) return viewReceipt(parts[1]);
      if (parts[0] === "chat" && parts[1]) return viewChat(parts[1]);
      if (role === "customer") {
        if (parts[0] === "new" && parts[1]) return viewNewRequest(parts[1], parts[2] === "tech" ? parts[3] : null, parts[2] === "job" ? Number(parts[3]) : null);
        if (parts[0] === "req" && parts[1]) return viewCustomerRequest(parts[1]);
        if (parts[0] === "my") return viewMyRequests();
        if (parts[0] === "home") return viewHomeFile();
        return viewCustomerHome();
      }
      if (role === "technician") {
        if (!S.profile.services.length || !S.profile.id_front_path) return viewTechOnboarding();
        if (S.profile.status !== "approved") return viewTechPending();
        if (parts[0] === "myjobs") return viewTechJobs();
        if (parts[0] === "job" && parts[1]) return viewTechJob(parts[1]);
        if (parts[0] === "nav" && parts[1]) return viewNavigation(parts[1]);
        if (parts[0] === "wallet") { if (FREE()) { location.hash = "#/"; return; } return viewWallet(); }
        return viewTechHome();
      }
      if (role === "admin") return viewAdmin(parts[1] || "techs");
    } catch (e) {
      console.error(e);
      render(`<div class="card center">${ic("alert", "lg")}<h3 style="margin-top:8px">${t("error_title")}</h3><div class="muted">${esc(errMsg(e))}</div><button class="btn light" onclick="location.reload()">${t("retry")}</button></div>`);
    }
  }

  // ======================= SPLASH & ONBOARDING =======================
  function hideSplash() {
    const sp = $("#splash");
    if (!sp) return;
    sp.classList.add("out");
    setTimeout(() => sp.remove(), 600);
  }
  function viewOnboarding() {
    const slides = [
      ["ob1", "radar"], ["ob2", "cash"], ["ob3", "shieldok"],
    ];
    let i = 0;
    const draw = () => {
      const [k, icon] = slides[i];
      render(`
        <div class="ob">
          <div class="ob-top"><span></span><button class="btn link ob-skip" id="skip">${t("ob_skip")}</button></div>
          <div class="ob-art ob-art-${i}">
            <div class="ob-orb"></div>
            ${i === 0 ? `<div class="ob-card c1">${svcIcon("plumbing", "li-ic")}<div><b>${tc("offers_n", "offers", 3)}</b><div class="cd-mini"><span></span></div></div></div>
                        <div class="ob-card c2">${ic("star", "sm")} ${num("4.9")}</div>
                        <div class="ob-trades">${CORE.map((k) => `<span class="pop-ic hue-${k}">${ic(SERVICES[k])}</span>`).join("")}</div>` : ""}
            ${i === 1 ? `<div class="ob-price"><span class="strike">${money(250)}</span><b>${money(225)}</b><span class="save small">${t("you_save", { n: money(25) })}</span></div>` : ""}
            ${i === 2 ? `<div class="ob-route"><svg viewBox="0 0 200 120"><path d="M20 100 C 60 100, 70 30, 110 40 S 160 20, 180 20" fill="none" stroke="#0EA371" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 9"/><circle cx="180" cy="20" r="9" fill="#fff" stroke="#0EA371" stroke-width="4"/><circle cx="20" cy="100" r="9" fill="#0EA371"/></svg><div class="ob-card c3">${ic("shieldok", "sm")} ${t("guarantee")}</div></div>` : ""}
            <div class="ob-ic">${ic(icon)}</div>
          </div>
          <div class="ob-text"><h1>${t(k + "_t")}</h1><p>${t(k + "_s")}</p></div>
          <div class="ob-dots">${slides.map((_, x) => `<span class="${x === i ? "on" : ""}"></span>`).join("")}</div>
          <button class="btn dark" id="nx">${i === slides.length - 1 ? t("ob_start") : t("ob_next")}</button>
          <button class="lang-inline" id="lng">${ic("globe", "sm")} ${t("other")}</button>
        </div>`);
      const done = () => { localStorage.setItem("onboarded", "1"); viewAuth(); };
      $("#nx").onclick = () => { if (i < slides.length - 1) { i++; draw(); } else done(); };
      $("#skip").onclick = done;
      $("#lng").onclick = () => { LANG = t("otherCode"); localStorage.setItem("lang", LANG); applyLang(); draw(); };
      // swipe
      let x0 = null;
      app().ontouchstart = (e) => { x0 = e.touches[0].clientX; };
      app().ontouchend = (e) => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        const fwd = LANG === "ar" ? dx > 50 : dx < -50, bwd = LANG === "ar" ? dx < -50 : dx > 50;
        if (fwd && i < slides.length - 1) { i++; draw(); } else if (bwd && i > 0) { i--; draw(); }
      };
    };
    draw();
  }

  // ======================= AUTH (phone-first, one time) =======================
  function viewAuth() {
    app().ontouchstart = app().ontouchend = null;
    let role = new URLSearchParams(location.search).get("pro") ? "technician" : sessionStorage.getItem("authRole") || "customer";
    const setRole = (v) => { role = v; sessionStorage.setItem("authRole", v); };
    // the account type is chosen up front and stays visible until the account is created
    const roleSeg = () => `<div class="seg role-seg" id="roleSeg">
        <button data-r="customer" class="${role === "customer" ? "on" : ""}">${ic("house", "sm")} ${t("role_c")}</button>
        <button data-r="technician" class="${role === "technician" ? "on" : ""}">${ic("tools", "sm")} ${t("role_t")}</button></div>`;
    const bindRole = (redraw) => $$("#roleSeg button").forEach((b) => (b.onclick = () => { if (b.dataset.r !== role) { setRole(b.dataset.r); redraw(); } }));
    let phone = "";
    const hero = (title, sub) => `<div class="auth-hero"><h1>${title}</h1><p>${sub}</p></div>`;

    const stepPhone = () => {
      render(`
        ${hero(t(role === "customer" ? "hero_c" : "hero_t"), t(role === "customer" ? "hero_c_sub" : "hero_t_sub"))}
        <div class="card auth-card">
          ${roleSeg()}
          <h3>${t("your_phone")}</h3>
          <div class="muted small" style="margin-bottom:12px">${t("once_only")}</div>
          <div class="phone-field"><span>+20</span><input id="ph" type="tel" inputmode="numeric" placeholder="10 1234 5678" value="${esc(phone)}" autocomplete="tel" /></div>
          <button class="btn dark" id="go">${t("continue")}</button>
        </div>
        <div class="trust-row">${ic("shieldok", "sm")} ${t("verified")} • ${t("guarantee")}</div>`);
      bindRole(() => { phone = $("#ph").value; stepPhone(); });
      const go = () => run($("#go"), async () => {
        phone = normPhone($("#ph").value);
        if (!/^01\d{9}$/.test(phone)) throw new Error(t("e_phone"));
        const { data: kind, error } = await sb.rpc("phone_account_type", { p_phone: phone });
        if (error) throw error;
        // a number registered as one type cannot be used as the other: stop and say so
        if ((kind === "technician" || kind === "customer") && kind !== role) {
          const isT = kind === "technician";
          openModal(`<div class="center">${ic("alert", "lg")}</div><h3 class="center">${t(isT ? "wrong_type_t" : "wrong_type_c")}</h3>
            <div class="muted center">${t(isT ? "wrong_type_t_sub" : "wrong_type_c_sub")}</div>
            <button class="btn dark" id="m-sw">${t(isT ? "login_as_t" : "login_as_c")}</button>
            <button class="btn link" id="m-no">${t("use_other_number")}</button>`, (m) => {
            $("#m-sw", m).onclick = () => { closeModal(); setRole(kind); stepLogin(kind); };
            $("#m-no", m).onclick = () => { closeModal(); $("#ph").focus(); $("#ph").select && $("#ph").select(); };
          });
          return;
        }
        kind ? stepLogin(kind) : stepRegister();
      });
      $("#go").onclick = go;
      $("#ph").onkeydown = (e) => { if (e.key === "Enter") go(); };
    };

    const stepLogin = (kind) => {
      // every number belongs to one account type; say so before signing in to the other one
      const other = (kind === "technician" || kind === "customer") && kind !== role;
      render(`
        ${hero(t("welcome_back"), `<span style="direction:ltr;display:inline-block">${esc(phone)}</span>`)}
        <div class="card auth-card">
          <button class="back" id="back">${ic("back", "sm rtl-flip")} ${t("change_phone")}</button>
          ${kind === "technician" || kind === "customer" ? `<div class="acc-kind ${other ? "warn" : ""}">${ic(kind === "technician" ? "tools" : "house", "sm")}<div class="grow"><b>${t(kind === "technician" ? "acc_is_t" : "acc_is_c")}</b>${other ? `<div class="xsmall">${t("acc_other_hint")}</div>` : ""}</div></div>` : ""}
          <label>${t("password")}</label>
          <input id="pw" type="password" autocomplete="current-password" />
          <button class="btn dark" id="go">${t("login")}</button>
          ${CFG.SUPPORT_WHATSAPP ? `<button class="btn link" id="forgot">${t("forgot")}</button>` : ""}
        </div>`);
      $("#pw").focus();
      if ($("#forgot")) $("#forgot").onclick = () => openModal(`<h3>${t("forgot_t")}</h3><div class="muted" style="margin-top:6px">${t("forgot_sub")}</div>
        <a class="btn ok" target="_blank" rel="noopener" href="https://wa.me/${CFG.SUPPORT_WHATSAPP}?text=${encodeURIComponent(t("forgot_msg", { p: phone }))}">${t("contact_support_wa")}</a>
        <button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => { $("#m-no", m).onclick = closeModal; });
      $("#back").onclick = stepPhone;
      const go = () => run($("#go"), async () => {
        const { error } = await sb.auth.signInWithPassword({ email: phoneToEmail(phone), password: $("#pw").value });
        if (error) throw error;
      });
      $("#go").onclick = go;
      $("#pw").onkeydown = (e) => { if (e.key === "Enter") go(); };
    };

    const stepRegister = () => {
      const ref = localStorage.getItem("ref") || "";
      render(`
        ${hero(t("first_time"), t("one_step"))}
        <div class="card auth-card">
          <button class="back" id="back">${ic("back", "sm rtl-flip")} ${t("change_phone")}</button>
          <div class="muted small" style="direction:ltr;text-align:start">${esc(phone)}</div>
          <label>${t("acc_type")}</label>
          ${roleSeg()}
          <label>${t("your_name")}</label><input id="nm" autocomplete="name" />
          <label>${t("make_pw")}</label><input id="pw" type="password" autocomplete="new-password" />
          ${role === "customer" ? `<label>${t("ref_code_ph")}</label><input id="ref" value="${esc(ref)}" style="text-transform:uppercase;direction:ltr" maxlength="10"/>` : ""}
          <button class="btn dark" id="go">${t(role === "customer" ? "lets_go" : "next")}</button>
          <div class="muted small center" style="margin-top:10px">${t("terms_agree")} <a href="terms.html" target="_blank">${t("terms_link")}</a></div>
        </div>`);
      $("#nm").focus();
      $("#back").onclick = stepPhone;
      bindRole(() => { const n = $("#nm").value; stepRegister(); $("#nm").value = n; });
      $("#go").onclick = () => run($("#go"), async () => {
        const full_name = $("#nm").value.trim();
        const password = $("#pw").value;
        if (!full_name) throw new Error(t("e_name"));
        if (password.length < 6) throw new Error(t("e_pw"));
        const data0 = { role, full_name, phone };
        if ($("#ref") && $("#ref").value.trim()) data0.ref = $("#ref").value.trim().toUpperCase();
        const { data, error } = await sb.auth.signUp({ email: phoneToEmail(phone), password, options: { data: data0 } });
        if (error) throw error;
        if (!data.session) throw new Error(t("e_activate"));
        localStorage.removeItem("ref"); sessionStorage.removeItem("authRole");
        toast(t("hello", { n: full_name.split(" ")[0] }));
      });
    };

    stepPhone();
  }

  // ======================= PUSH NOTIFICATIONS =======================
  const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!CFG.VAPID_PUBLIC_KEY;
  function b64ToU8(b64) {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
  }
  async function enablePush(silent) {
    if (!pushSupported()) { if (!silent) toast(t("notif_ios"), true); return false; }
    if (Notification.permission === "denied") { if (!silent) toast(t("notif_denied"), true); return false; }
    if (silent && Notification.permission !== "granted") return false;
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm !== "granted") { if (!silent) toast(t("notif_denied"), true); return false; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(CFG.VAPID_PUBLIC_KEY) });
    const j = sub.toJSON();
    await sb.from("push_subscriptions").upsert({ user_id: S.profile.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: "endpoint" });
    if (!silent) toast(t("notif_on"));
    return true;
  }
  const pushOn = () => pushSupported() && Notification.permission === "granted";

  // ======================= PROFILE =======================
  async function viewProfile() {
    const p = S.profile;
    const isC = p.role === "customer", isT = p.role === "technician";
    const reward = Number(S.settings.referral_reward || 0);
    render(`
      <div class="card profile-head">
        <label class="avatar-edit" for="av">${avatar(p, "xl")}<span class="cam">${ic("camera")}</span></label>
        <input id="av" type="file" accept="image/*" class="hidden"/>
        <div class="grow">
          <h2 style="margin:0">${esc(p.full_name)} ${verifiedTag(p)}</h2>
          <div class="muted small" style="direction:ltr;text-align:start">${esc(p.phone)}</div>
          <span class="badge">${t("r_" + p.role)}</span>
        </div>
      </div>
      ${isT ? `<div class="kpis three">
          <div class="card"><div class="num">${stars(p.rating_avg, p.rating_count)}</div><div class="muted small">${t("rating")}</div></div>
          <div class="card"><div class="num">${num(p.jobs_count)}</div><div class="muted small">${t("jobs_done", { n: "" }).trim()}</div></div>
          <div class="card"><div class="num">${num(p.years_exp || 0)}</div><div class="muted small">${t("years")}</div></div>
        </div>
        <a class="btn light" href="#/tech/${p.id}">${ic("user", "sm")} ${t("view_profile")}</a>` : ""}
      ${isC && !FREE() ? `
        <div class="card credit-card">
          <div class="row between"><div><div class="muted small" style="color:#AEB7C6">${t("credit")}</div><div class="price" style="color:#fff;font-size:28px">${money(p.credit)}</div></div><div class="gift-ic">${ic("gift")}</div></div>
          <div class="row" style="margin-top:12px"><input id="promo" class="grow" placeholder="${t("promo_ph")}" style="text-transform:uppercase;direction:ltr"/><button class="btn small light" id="apply" style="margin:0;width:auto">${t("apply")}</button></div>
        </div>
        <div class="card invite">
          <div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("share")}</div><div class="grow"><h3>${t("invite")}</h3><div class="muted small">${t("invite_sub", { n: money(reward) })}</div></div></div>
          <div class="code-box"><span class="muted small">${t("your_code")}</span><b dir="ltr">${esc(p.referral_code || "")}</b><button class="chip-btn" id="cpy">${ic("doc", "xs")} ${t("copy")}</button></div>
          <button class="btn" id="shr">${ic("share", "sm")} ${t("share")}</button>
        </div>` : ""}
      ${isC ? `
        <h2>${t("my_addresses")}</h2><div id="addrs"><div class="loading"><div class="spinner"></div></div></div>` : ""}
      <div class="card">
        <div class="row between notif-row">
          <div class="row grow">${ic("bell")}<div><b>${t("notif_t")}</b><div class="muted small">${pushOn() ? t("notif_on") : t("notif_sub")}</div></div></div>
          ${pushOn() ? `<span class="badge ok">${ic("check", "xs")}</span>` : `<button class="btn small" id="pushon" style="width:auto;margin:0">${t("notif_enable")}</button>`}
        </div>
      </div>
      <div class="card">
        <label style="margin-top:0">${t("language")}</label>
        <div class="seg" id="lng"><button data-l="ar" class="${LANG === "ar" ? "on" : ""}">العربية</button><button data-l="en" class="${LANG === "en" ? "on" : ""}">English</button></div>
        <label>${t("name")}</label><input id="nm" value="${esc(p.full_name)}" />
        ${isT ? `<label>${t("area")}</label><input id="area" value="${esc(p.area)}" />
          <label>${t("years")}</label><input id="yrs" type="number" inputmode="numeric" min="0" max="60" value="${p.years_exp ?? ""}" />
          <label>${t("bio")}</label><textarea id="bio" placeholder="${t("bio_ph")}">${esc(p.bio || "")}</textarea>` : ""}
        <button class="btn light" id="save">${t("save")}</button>
      </div>
      <div class="card menu">
        <a href="#/help">${ic("help")}<span class="grow">${t("help")}</span>${ic("chev", "rtl-flip sm")}</a>
        <a href="terms.html" target="_blank">${ic("doc")}<span class="grow">${t("terms_t")}</span>${ic("chev", "rtl-flip sm")}</a>
        <a href="privacy.html" target="_blank">${ic("shield")}<span class="grow">${t("privacy_t")}</span>${ic("chev", "rtl-flip sm")}</a>
        <a href="landing.html" target="_blank">${ic("globe")}<span class="grow">${t("landing")}</span>${ic("chev", "rtl-flip sm")}</a>
      </div>
      <div class="card menu">
        ${CFG.SUPPORT_WHATSAPP ? `<a href="#" id="chPhone">${ic("phone")}<span class="grow">${t("change_phone_acc")}<div class="muted xsmall">${esc(p.phone || "")}</div></span>${ic("chev", "rtl-flip sm")}</a>` : ""}
        <a href="#" id="cpw">${ic("shield")}<span class="grow">${t("cpw")}</span>${ic("chev", "rtl-flip sm")}</a>
        ${p.role === "admin" ? `<a href="#" id="rst">${ic("user")}<span class="grow">${t("rst")}</span>${ic("chev", "rtl-flip sm")}</a><a href="#" id="adel">${ic("close")}<span class="grow">${t("adel")}</span>${ic("chev", "rtl-flip sm")}</a>` : `<a href="#" id="blkL">${ic("user")}<span class="grow">${t("blk_list")}</span>${ic("chev", "rtl-flip sm")}</a>`}
        <a href="#" id="delAcc" class="danger-link">${ic("close")}<span class="grow">${t("delete_acc")}</span>${ic("chev", "rtl-flip sm")}</a>
      </div>
      <div class="card flat row">${ic("shield")}<div class="muted small">${t("privacy")}</div></div>
      <button class="btn ghost" id="out">${ic("logout", "sm")} ${t("logout")}</button>`);
    if ($("#chPhone")) $("#chPhone").onclick = (e) => {
      e.preventDefault();
      window.open(`https://wa.me/${CFG.SUPPORT_WHATSAPP}?text=${encodeURIComponent(t("change_phone_msg", { n: p.full_name || "", o: p.phone || "" }))}`, "_blank", "noopener");
    };
    $("#cpw").onclick = (e) => { e.preventDefault(); changePassword(); };
    if ($("#rst")) $("#rst").onclick = (e) => { e.preventDefault(); resetPassword(); };
    if ($("#adel")) $("#adel").onclick = (e) => { e.preventDefault(); adminDelete(); };
    if ($("#blkL")) $("#blkL").onclick = (e) => { e.preventDefault(); run(null, blockedList); };
    $("#delAcc").onclick = (e) => { e.preventDefault(); run(null, async () => {
      if (!(await confirmBox(t("delete_q"), t(isT ? "delete_sub_t" : "delete_sub"), t("delete_ok"), true))) return;
      const word = await askText(t("delete_type"), "", t("delete_ok"));
      if (!word || word.replace(/\s/g, "").toUpperCase() !== t("delete_word").toUpperCase()) { if (word) toast(t("delete_mismatch"), true); return; }
      const { error } = await sb.rpc("delete_my_account");
      if (error) throw error;
      stopBroadcast(); stopSharing();
      localStorage.removeItem("onboarded");
      toast(t("delete_done"));
      await signOutHere();
    }); };
    $$("#lng button").forEach((b) => (b.onclick = () => setLang(b.dataset.l)));
    $("#av").onchange = () => run(null, async () => {
      const f = $("#av").files[0]; if (!f) return;
      const url = publicUrl(await upload("photos", f, "avatar", 512));
      const { error } = await sb.from("profiles").update({ avatar_url: url }).eq("id", p.id);
      if (error) throw error;
      S.profile.avatar_url = url; toast(t("saved")); viewProfile();
    });
    if ($("#pushon")) $("#pushon").onclick = (e) => run(e.currentTarget, async () => { if (await enablePush(false)) viewProfile(); });
    $("#save").onclick = (e) => run(e.currentTarget, async () => {
      const upd = { full_name: $("#nm").value.trim() };
      if ($("#area")) upd.area = $("#area").value.trim();
      if ($("#yrs")) upd.years_exp = $("#yrs").value === "" ? null : Math.max(0, Math.min(60, Number($("#yrs").value)));
      if ($("#bio")) upd.bio = $("#bio").value.trim().slice(0, 400);
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(S.profile, upd);
      toast(t("saved"));
    });
    $("#out").onclick = async () => {
      if (!(await confirmBox(t("logout_q"), t("logout_sub"), t("logout_ok"), true))) return;
      await signOutHere();
    };
    if (!isC) return;
    const inviteText = t("invite_msg", { c: p.referral_code, n: money(reward), u: `${APP_URL}?ref=${p.referral_code}` });
    if ($("#cpy")) $("#cpy").onclick = async () => { try { await navigator.clipboard.writeText(p.referral_code); toast(t("copied")); } catch (e) { /* ignore */ } };
    if ($("#shr")) $("#shr").onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: "inwork", text: inviteText }); } catch (e) { /* cancelled */ } }
      else window.open(`https://wa.me/?text=${encodeURIComponent(inviteText)}`, "_blank");
    };
    if ($("#apply")) $("#apply").onclick = (e) => run(e.currentTarget, async () => {
      const code = $("#promo").value.trim();
      if (!code) return;
      const { data, error } = await sb.rpc("redeem_promo", { p_code: code });
      if (error) throw error;
      toast(t("promo_ok", { n: money(data) }));
      await loadProfile(); setNav(); viewProfile();
    });
    const drawAddr = async () => {
      const { data } = await sb.from("addresses").select("*").eq("user_id", p.id).order("created_at", { ascending: false });
      $("#addrs").innerHTML = (data || []).length ? `<div class="card">${data.map((a) => `
        <div class="addr-row"><div class="li-ic" style="background:#EEF1F6;color:#0B1526">${ic(/عمل|work|office|مكتب/i.test(a.label) ? "store" : "home")}</div>
          <div class="grow"><b>${esc(a.label || t("address"))}</b><div class="muted small">${esc(a.address)}</div></div>
          <button class="icon-btn del" data-id="${a.id}" aria-label="${t("delete")}">${ic("close", "sm")}</button></div>`).join("")}</div>`
        : `<div class="card flat muted small">${t("no_addresses")}</div>`;
      $$(".del").forEach((b) => (b.onclick = () => run(b, async () => {
        const { error } = await sb.from("addresses").delete().eq("id", b.dataset.id);
        if (error) throw error;
        drawAddr();
      })));
    };
    drawAddr();
  }

  // ======================= HELP =======================
  function viewHelp() {
    const faqs = [1, 2, 3, 4, 5];
    render(`
      <div class="row" style="margin-bottom:12px">${backLink()}<h1 class="grow" style="margin:0">${t("help_t")}</h1></div>
      <div class="guarantee-hero">
        <div class="g-badge">${ic("shieldok")}</div>
        <h2>${t("guarantee")}</h2>
        <p>${t("guarantee_sub")}</p>
      </div>
      <h2>${t("faq")}</h2>
      <div class="card faq">${faqs.map((i) => `<details><summary>${t(`faq${i}_q`)}${ic("chev", "sm chev-d")}</summary><p>${t(`faq${i}_a`)}</p></details>`).join("")}</div>
      <div class="card menu">
        ${CFG.SUPPORT_WHATSAPP ? `<a target="_blank" rel="noopener" href="https://wa.me/${esc(CFG.SUPPORT_WHATSAPP)}">${ic("wa")}<span class="grow">${t("contact_support")}</span>${ic("chev", "rtl-flip sm")}</a>` : ""}
        <a href="#" id="rep">${ic("flag")}<span class="grow">${t("report_issue")}</span>${ic("chev", "rtl-flip sm")}</a>
        <a href="terms.html" target="_blank">${ic("doc")}<span class="grow">${t("terms_t")}</span>${ic("chev", "rtl-flip sm")}</a>
        <a href="privacy.html" target="_blank">${ic("shield")}<span class="grow">${t("privacy_t")}</span>${ic("chev", "rtl-flip sm")}</a>
      </div>`);
    $("#rep").onclick = (e) => { e.preventDefault(); run(null, async () => {
      const body = await askText(t("problem_q"), t("problem_ph"));
      if (!body) return;
      const { error } = await sb.from("reports").insert({ reporter_id: S.profile.id, body, kind: "support" });
      if (error) throw error;
      toast(t("problem_sent"));
    }); };
  }

  // ======================= CUSTOMER =======================
  // Arabic-aware text normaliser for the issue search
  const normAr = (x) => String(x || "").toLowerCase()
    .replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[()،,.-]/g, " ").replace(/\s+/g, " ").trim();
  // Arabic number agreement: ٣–١٠ خدمات، ١١+ خدمة
  const nServices = (n) => LANG === "en" ? t("n_services", { n: num(n) }) : n === 1 ? "خدمة واحدة" : n === 2 ? "خدمتان" : n <= 10 ? `${num(n)} خدمات` : `${num(n)} خدمة`;
  const nJobs = (n) => { n = Number(n) || 0; return LANG === "en" ? `${num(n)} ${t("jobs")}` : n === 0 ? "لا أعمال بعد" : n === 1 ? "عمل واحد" : n === 2 ? "عملان" : n <= 10 ? `${num(n)} أعمال` : `${num(n)} عملًا`; };
  const jobHref = (j) => `#/new/${j.service}/job/${j.id}`;
  // lowest price of one unit across the areas the item is priced for
  const fromPrice = (j) => { const f = jtFactors(j).find((x) => x.k === "AREA"); return Math.min(...(f ? f.o.map((_, i) => fairMarket(j, 1, { AREA: i }, "today").market) : [fairMarket(j, 1, {}, "today").market])); };
  const jobPrice = (j) => j.quote_only ? t("q_price", { p: money(j.market_price) }) : t("from_price", { p: money(fromPrice(j)) });
  // Everyday Egyptian words for each job, so a customer can describe the problem in their own words
  const JOB_HINTS = {
    "تركيب وتوصيل غسالة (مياه وصرف)": "تركيب توصيل وصل وصله غساله جديده خرطوم صرف دخول مياه تركيب الغساله",
    "تغيير حنفية أو خلاط": "حنفيه حنفيات خلاط خلاطات بتنقط تنقيط بينقط بتخر بيخر بتسرب بيسرب دش شاور بطاريه",
    "تسليك حوض أو بالوعة": "مسدود مسدوده سده انسداد بيصرف مش بيصرف طافح طفح بالوعه بلاعه صرف حوض مطبخ حمام ريحه مجاري تسليك",
    "تصليح سيفون الحمام": "سيفون صندوق طرد تواليت قاعده حمام بيسرب بيخر مش بيملا مش بيشد سايب",
    "كشف وإصلاح تسريب مياه": "تسريب تسرب بيسرب بتسرب نش رشح ميه مياه مية نازله سقف حيطه رطوبه فاتوره عداد بيلف مخفي تحت البلاط",
    "تغيير محبس المياه": "محبس محابس مقفول مش بيقفل بيسرب سكينه",
    "تصليح موتور مياه": "موتور ماتور طلمبه رفع ضعيف الضغط ضغط مش بيرفع مش بيشتغل بيفصل",
    "تغيير شمعات فلتر مياه الشرب": "فلتر شمع شمعه شمعات تنقيه مياه شرب",
    "تركيب قاعدة حمام": "قاعده تواليت كرسي افرنجي بلدي مرحاض مكسوره بتتهز تركيب",
    "تركيب حوض حمام أو مطبخ": "حوض احواض مطبخ حمام تركيب جديد مكسور",
    "تركيب أو تغيير سخان": "سخان سخانات تركيب جديد تغيير",
    "تغيير خرطوم أو وصلة مياه": "خرطوم وصله وصلات ليّ لي بيسرب",
    "تغيير مفتاح أو بريزة": "مفتاح مفاتيح بريزه برايز فيشه فيش كبس محروق محروقه سايبه مكسوره بتطلع شرار",
    "تركيب نجفة": "نجفه نجف تعليق ثريا",
    "كشف عطل أو ماس كهربائي": "ماس شرار شراره ريحه حريق النور قاطع مفيش كهربا فاصل بيفصل نور قاطعه الكهربا عطل كشف لمبه مش شغاله",
    "تغيير قاطع (بريكر)": "قاطع بريكر سكينه بيفصل فاصل بينزل",
    "تركيب شفاط": "شفاط هوايه مطبخ حمام",
    "تركيب سبوت أو كشاف إضاءة": "سبوت سبوتات كشاف كشافات ليد اضاءه لمبه لمبات",
    "تركيب مروحة سقف": "مروحه مراوح سقف",
    "ترتيب لوحة الكهرباء (بلورة)": "لوحه بلوره لوحه الكهربا قواطع بتفصل كتير",
    "إضافة بريزة أو مفتاح جديد": "نقطه جديده بريزه زياده مجرى خط جديد سلك",
    "صيانة وتنظيف تكييف": "صيانه تنظيف غسيل فلتر تكييف ريحه وحش صوت",
    "شحن فريون التكييف": "فريون شحن تكييف بيبرد يبرد بيساقع ساقع هوا سخن حر",
    "فك وتركيب تكييف": "فك نقل تركيب تكييف عزال",
    "تسريب مياه من التكييف": "بينقط ميه بيطلع ميه بيسرب نقط تكييف",
    "التكييف لا يبرّد (معاينة)": "بيبرد يبرد بيساقع ساقع حر سخن ضعيف صوت",
    "تركيب تكييف جديد": "تكييف جديد تركيب سبليت",
    "تغيير كالون": "كالون كوالين قفل مفتاح الباب مش بيقفل مش بيفتح مكسور اتقفل علي",
    "تصليح أو ضبط باب": "باب ابواب مش بيقفل بيحك بيزيق مايل مفصله واقع",
    "ضبط أبواب المطبخ أو الدولاب": "ضلفه ضلف مفصله مفصلات مايله واقعه مطبخ دولاب درج",
    "تصليح دولاب أو أثاث": "دولاب درج ادراج سرير كنبه انتريه كرسي اثاث مكسور",
    "فك أو تركيب أثاث (سرير، دولاب)": "فك تركيب سرير دولاب نقل عزال اثاث ايكيا",
    "إصلاح شباك سحاب ثقيل أو لا يتحرك": "بكر شباك سحاب مش بيتحرك تقيل بيزيق مش بيتقفل",
    "تركيب سلك ناموس للشباك": "سلك منخل ناموس دبان حشرات",
    "إحكام الشباك ضد التراب والهواء": "كاوتش جلب تراب هوا بيدخل صوت مطر",
    "تغيير لوح زجاج": "ازاز زجاج مكسور مشروخ لوح",
    "إصلاح شرخ أو فتحة في الجبس": "جبس شرخ فتحه خرم سقف معلق",
    "إصلاح جزء ساقط من السقف": "سقف واقع ساقط نازل جبس",
    "معالجة تسريب سطح": "سطح نش رشح ميه نازله سقف مطر عزل",
    "معالجة تسريب حمام": "حمام نش رشح ميه نازله تحت الجيران عزل",
    "ترميم دهان جزئي": "دهان دهانات حيطه حيطان بقع وسخ مقشر بيقشر",
    "معالجة رطوبة ودهان": "رطوبه عفن نش حيطه مبلوله بقع",
    "معالجة شروخ ودهان": "شرخ شروخ حيطه مشروخه",
    "ترميم محارة": "محاره لياسه واقعه بتقع حيطه",
    "معالجة شروخ المحارة": "شرخ شروخ محاره",
    "تغيير بلاطات تالفة": "بلاط بلاطه بلاطات سيراميك بورسلين مكسور مكسوره مشروخ طالع مرفوع بيطبل",
    "ملء الفواصل بين البلاط": "فواصل روبه سقيه بين البلاط",
    "إصلاح أو تغيير الوزرة": "وزره نعل حيطه",
    "تصليح غسالة ملابس": "غساله غسالات هدوم ملابس مش بتعصر مش بتلف بتسرب مش بتصفي بتهز صوت",
    "تصليح ثلاجة": "ثلاجه تلاجه فريزر ديب مش بتبرد مش بتساقع بتسرب تلج صوت",
    "تصليح سخان مياه": "سخان مش بيسخن ميه سخنه بيفصل بيسرب غاز كهربا",
    "تصليح غسالة أطباق": "غساله اطباق صحون مواعين",
    "تصليح بوتاجاز أو فرن": "بوتاجاز فرن عين عيون مش بتولع غاز",
    "تصليح ميكروويف": "ميكروويف مايكرويف مش بيسخن",
  };
  const STOP = new Set("في من مش عايز عاوز عايزه محتاج محتاجه عندي عندنا الشقه شقه البيت بيت جدا خالص او و فيه فيها بتاع حد فني ايه مع علي على انا عشان علشان لو كده ده دي دا ممكن مره كل اي".split(" "));
  // strip the article and common Egyptian verb prefixes: الحنفية → حنفيه، بيسرب → سرب
  const stem = (w) => w.replace(/^(وال|بال|فال|كال|لل|ال)/, "").replace(/^(بي|بت|هي|هت|بن)(?=..)/, "");
  const toks = (x) => normAr(x).split(" ").filter((w) => w.length > 1 && !STOP.has(w));
  const tokMatch = (a, b) => a === b || (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a)));
  // suggest an item and a quantity from what the customer typed (free, rule-based)
  const SYN = {
    ادراج: "درج", سحابات: "مجاري", سحابه: "مجاري", ابواب: "باب", ضلف: "ضلفه", رفوف: "رف", ارفف: "رف", مفاصل: "مفصلات", مفصله: "مفصلات",
    كراسي: "كرسي", ترابيزات: "ترابيزه", طرابيزه: "ترابيزه", شبابيك: "شباك", حنفيات: "حنفيه", لمبات: "لمبه", اكر: "اكره", مقابض: "مقبض",
    ترابيس: "ترباس", اوضه: "غرفه", اوض: "غرفه", غرف: "غرفه", حيطان: "حائط", حيطه: "حائط", تلفزيونات: "تلفزيون", شاشه: "تلفزيون", شاشات: "تلفزيون",
    كوالين: "كالون", قفل: "كالون", اقفال: "كالون", دواليب: "دولاب", سراير: "سرير", مخلوع: "تصليح", مخلوعه: "تصليح", مكسور: "تصليح", مكسوره: "تصليح",
    بايظ: "تصليح", بايظه: "تصليح", واقع: "تصليح", واقعه: "تصليح", متخلخل: "متخلخله", بيتهز: "متخلخله", بتتهز: "متخلخله", تعليق: "تركيب", اعلق: "تركيب", اركب: "تركيب",
    عواميد: "عود", اعواد: "عود", نيشات: "نيش", مطابخ: "مطبخ",
  };
  const NUM_WORDS = { واحد: 1, واحده: 1, اتنين: 2, اثنين: 2, تلاته: 3, ثلاثه: 3, تلات: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, تمانيه: 8, ثمانيه: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10 };
  const VERBS = ["تصليح", "تركيب", "تغيير", "ضبط", "فك", "اصلاح"];
  const plainW = (w) => { const x = stem(w); return SYN[x] || x.replace(/(ات|ين|ون)$/, "") || x; };
  function suggestFromText(text, service) {
    const raw = normAr(text).replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
    const words = toks(raw).map(plainW).filter((w) => w.length > 1);
    if (words.length < 2) return [];
    const has = (list, w) => list.some((h) => tokMatch(w, h));
    const scored = S.jobTypes.filter((j) => j.active && j.service === service && !j.is_inspection).map((j) => {
      const name = toks(j.name_ar).map(plainW), unit = toks(`${j.unit_ar || ""} ${j.qty_ar || ""}`).map(plainW), d = toks(j.desc_ar || "").map(plainW);
      const sc = words.reduce((a, w) => a + (VERBS.includes(w) ? (has(name, w) ? 1 : 0) : has(name, w) ? 3 : has(unit, w) ? 2 : has(d, w) ? 1 : 0), 0);
      return [sc, j];
    }).filter(([sc]) => sc >= 3).sort((a, b) => b[0] - a[0]);
    if (!scored.length) return [];
    const m = raw.match(/\d+(\.\d+)?/);
    let n = m ? Number(m[0]) : 0;
    if (!n) for (const w of raw.split(" ")) if (NUM_WORDS[stem(w)]) { n = NUM_WORDS[stem(w)]; break; }
    const top = scored[0][0];
    return scored.filter(([sc]) => sc >= top * 0.75).slice(0, 2).map(([, j]) => ({ j, qty: Math.max(1, unitOf(j) === "job" || !n ? 1 : Math.min(Number(j.qty_max) || 1000, isCount(j) ? Math.round(n) : Math.ceil(n))) }));
  }
  function searchIssues(q) {
    const words = toks(q).map(stem).filter((w) => w.length > 1);
    if (!words.length) return { jobs: [], svcs: [] };
    const hit = (list) => words.filter((w) => list.some((h) => tokMatch(w, h))).length;
    const has = (list, w) => list.some((h) => tokMatch(w, h));
    const jobs = S.jobTypes.filter((j) => j.active).map((j) => {
      const name = toks(`${j.name_ar} ${j.name_en || ""}`).map(stem);
      const hints = toks(JOB_HINTS[j.name_ar] || "").map(stem);
      const svc = toks(`${SVC_WORDS[j.service] || ""} ${svcName(j.service)}`).map(stem);
      // each word counts once, by the strongest place it matches: job name > everyday words > trade
      const hh = hit(hints);
      let sc = words.reduce((a, w) => a + (has(name, w) ? 3 : has(hints, w) ? 2 : has(svc, w) ? (j.quote_only ? 2 : 1) : 0), 0);
      if (!hh && !j.quote_only && /معاينه|other/.test(normAr(j.name_ar + " " + (j.name_en || "")))) sc -= 1.5;
      return [sc, j];
    }).filter(([sc]) => sc >= 2).sort((a, b) => b[0] - a[0]);
    const top = jobs.length ? jobs[0][0] : 0;
    const best = jobs.filter(([sc]) => sc >= top * 0.7).slice(0, 5).map(([, j]) => j);
    const svcs = Object.keys(SERVICES).filter((k) => hit(toks(`${SVC_WORDS[k]} ${svcName(k)}`).map(stem)) > 0
      || best.some((j) => j.service === k)).slice(0, 4);
    return { jobs: best, svcs };
  }


  async function viewCustomerHome() {
    const popular = POPULAR.map((n) => S.jobTypes.find((j) => j.active && j.name_ar === n)).filter(Boolean);
    const count = (k) => S.jobTypes.filter((j) => j.active && j.service === k).length;
    const svcTile = (k) => `<a class="fx-card hue-${k}" href="#/new/${k}"><div class="fx-ic">${ic(SERVICES[k])}</div><b>${svcName(k)}</b><span>${S.jobTypes.some((j) => j.active && j.service === k && j.quote_only) ? t("q_tile") : nServices(count(k))}</span></a>`;
    render(`
      <div id="hmap" class="map-full"></div>
      <div class="sheet floating home-sheet">
        <div class="grab"></div>
        <div class="hello">
          <div class="muted small">${t("hello_n", { n: firstName(S.profile.full_name) })}</div>
          <h2>${t("what_broke")}</h2>
        </div>
        <label class="fix-search">${ic("search", "sm")}<input id="q" type="search" autocomplete="off" placeholder="${t("search_ph")}"/><button id="qx" class="q-clear hidden" aria-label="${t("cancel")}">${ic("close", "sm")}</button></label>
        <div id="qres"></div>
        <div id="homeBody">
          <div id="active"></div>
          <div class="sec-h"><span>${t("grp_repairs")}</span></div>
          <div class="fx-grid">
            ${CORE.map(svcTile).join("")}
          </div>
          ${count("cleaning") ? `<div class="sec-h"><span>${t("grp_clean")}</span></div>
          <a class="wide-card hue-cleaning" href="#/new/cleaning"><div class="fx-ic">${ic("broom")}</div><div class="grow"><b>${t("clean_t")}</b><span>${t("from_price", { p: money(Math.min(...S.jobTypes.filter((j) => j.active && j.service === "cleaning" && !j.quote_only).map(fromPrice))) })}</span></div>${ic("chev", "sm")}</a>` : ""}
          <div class="sec-h"><span>${t("grp_home_fix")}</span></div>
          <div class="fx-grid small">${HOME_FIX.map(svcTile).join("")}</div>
          ${popular.length ? `<div class="sec-h"><span>${t("popular")}</span><span class="muted xsmall">${t("one_tap")}</span></div>
          <div class="pop-row">${popular.map((j) => `<a class="pop-card" href="${jobHref(j)}"><div class="pop-ic hue-${j.service}">${ic(SERVICES[j.service])}</div><b>${esc(jtName(j))}</b><span>${jobPrice(j)}</span></a>`).join("")}</div>` : ""}
          <div class="how">
            ${[["search", "how1"], ["workers", "how2"], ["shieldok", "how3"]].map(([i, k], x) => `<div class="how-step"><div class="how-n">${num(x + 1)}</div><b>${t(k + "_t")}</b><span>${t(k + "_s")}</span></div>`).join("")}
          </div>
          <div class="home-trust">
            <span>${ic("check", "xs")} ${t("below_market")}</span>
            <span>${ic("shieldok", "xs")} ${t("guarantee")}</span>
            <span>${ic("cash", "xs")} ${t("pay_after")}</span>
          </div>
        </div>
      </div>`, true);
    const q = $("#q"), drawQ = () => {
      const v = q.value.trim();
      $("#qx").classList.toggle("hidden", !v);
      $("#homeBody").classList.toggle("hidden", !!v);
      if (!v) { $("#qres").innerHTML = ""; return; }
      const { jobs, svcs } = searchIssues(v);
      $("#qres").innerHTML = jobs.length || svcs.length ? `
        ${jobs.length ? `<div class="card q-list">${jobs.map((j) => `<a href="${jobHref(j)}"><div class="pop-ic hue-${j.service}">${ic(SERVICES[j.service])}</div><div class="grow"><b>${esc(jtName(j))}</b><div class="muted xsmall">${svcName(j.service)} • ${jobPrice(j)}</div></div>${ic("chev", "rtl-flip sm")}</a>`).join("")}</div>` : ""}
        ${svcs.length ? `<div class="sec-h"><span>${t("or_pick_trade")}</span></div><div class="chips">${svcs.map((k) => `<a class="chip" href="#/new/${k}">${svcName(k)}</a>`).join("")}</div>` : ""}`
        : `<div class="card flat center q-empty">${ic("help")}<b>${t("q_none")}</b><div class="muted small">${t("q_none_sub")}</div><div class="chips" style="justify-content:center;margin-top:10px">${CORE.map((k) => `<a class="chip" href="#/new/${k}">${svcName(k)}</a>`).join("")}</div></div>`;
    };
    q.oninput = drawQ;
    q.onfocus = () => { const sh = $(".home-sheet"); if (sh) sh.classList.add("tall"); };
    $("#qx").onclick = (e) => { e.preventDefault(); q.value = ""; drawQ(); q.focus(); };
    const map = makeMap($("#hmap"), S.lastLoc || CAIRO, S.lastLoc ? 15 : 12, { gmaps: () => gmPlace(S.lastLoc || CAIRO) });
    let me = null;
    const showMe = (loc) => {
      if (me) me.setLatLng(loc); else me = L.marker(loc, { icon: pinIcon("user", "#0B1526") }).addTo(map);
      map.setView(loc, 15);
    };
    if (S.lastLoc) showMe(S.lastLoc);
    getPosition().then(showMe).catch(() => {});
    const { data: all } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(200);
    const data = (all || []).filter((r) => ["open", "assigned", "on_the_way", "arrived", "working", "review"].includes(r.status)).slice(0, 3);
    const soon = dueMaintenance(all || []).filter((m) => m.due - new Date() < 21 * 864e5)[0];
    if (soon && $("#active")) $("#active").insertAdjacentHTML("beforebegin", `<a class="maint-nudge" href="#/home">${ic("calendar", "sm")}<div class="grow"><b>${esc(jtName(soon.jt))}</b><div class="small">${soon.due <= new Date() ? t("maint_due_now") : t("maint_due_on", { d: fmtDate(soon.due) })}</div></div>${ic("chev", "rtl-flip sm")}</a>`);
    if (data && data.length && $("#active")) {
      $("#active").innerHTML = data.map((r) => `
        <a class="active-card" href="#/req/${r.id}">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow"><b>${esc(jobName(r))}</b><div>${r.status === "open" ? `<span class="pulse-dot"></span> ` : ""}${LIVE.includes(r.status) ? `<span class="live-tag">${t("live")}</span> ` : ""}${badge(r.status)}</div></div>
          ${ic("chev", "rtl-flip")}
        </a>`).join("");
    }
    if (pushSupported() && Notification.permission === "default" && !sessionStorage.getItem("pushAsked")) {
      sessionStorage.setItem("pushAsked", "1");
      setTimeout(() => { if ($("#active")) $("#active").insertAdjacentHTML("beforeend", `<button class="notif-nudge" id="nudge">${ic("bell", "sm")} ${t("notif_enable")} <span class="muted xsmall">${t("notif_sub")}</span></button>`); const n = $("#nudge"); if (n) n.onclick = () => run(n, async () => { await enablePush(false); n.remove(); }); }, 1500);
    }
  }

  async function viewMyRequests() {
    render(`<h1>${t("my_requests")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const techs = await profilesMap((data || []).map((r) => r.technician_id));
      $("#list").innerHTML = (data || []).length ? data.map((r) => { const tp = techs[r.technician_id]; return `
        <a class="card click list-item" href="#/req/${r.id}">
          ${tp ? `<div class="li-av">${avatar(tp)}<span class="li-av-svc">${svcIcon(r.service, "")}</span></div>` : svcIcon(r.service, "li-ic")}
          <div class="grow">
            <div class="row between"><b>${esc(jobName(r))}</b>${badge(r.status)}</div>
            ${tp ? `<div class="small li-tech">${esc(tp.full_name || t("technician"))} ${verifiedTag(tp)}</div>` : ""}
            <div class="row between"><span class="muted small">${timeAgo(r.created_at)}${qtyText(r) ? " • " + qtyText(r) : ""}</span><b>${money(r.final_price ? Number(r.final_price) - Number(r.credit_used || 0) + partsDue(r) : r.offered_price)}</b></div>
          </div>
        </a>`; }).join("") : `<div class="empty">${ic("list")}<div>${t("no_requests")}</div><a class="btn" href="#/">${t("order_tech")}</a></div>`;
    };
    await draw();
    listen("myreq", "requests", `customer_id=eq.${S.profile.id}`, () => draw().catch(console.error));
  }

  async function viewNewRequest(service, prefTech, jobId) {
    if (!SERVICES[service]) { location.hash = "#/"; return; }
    let unsure = false, slot = "any";
    let jt = null, price = 0, when = todayOver() ? "tomorrow" : "today", qty = 1, useCredit = !FREE() && Number(S.profile.credit) > 0, answers = {};
    const files = [];
    const jobs = S.jobTypes.filter((j) => j.service === service && j.active);
    const quoteJob = jobs.find((j) => j.quote_only);
    const bigCards = !!quoteJob || service === "cleaning";
    const pre = (jobId ? jobs.find((j) => j.id === jobId) : null) || (quoteJob && jobs.length === 1 ? quoteJob : null);
    const repJobs = jobs;
    // jobs priced per device by capacity (AC): the customer can list several devices, each with its own service
    const multiJobs = jobs.filter((j) => jtFactors(j).some((f) => f.k === "HP"));
    const isMulti = (j) => multiJobs.length > 1 && multiJobs.includes(j);
    let units = null;
    // plumbing, electrical, carpentry: an inspection (one fixed fee) or a technician's day (priced by area)
    const chip = (j) => bigCards ? `<button class="chip opt" data-j="${j.id}"><span class="opt-ic">${ic(j.quote_only ? "search" : unitOf(j) === "day" ? "calendar" : "home")}</span><span class="grow"><b>${esc(jtName(j))}</b><small>${t(j.quote_only ? "q_opt_s" : unitOf(j) === "day" ? "day_opt_s" : "size_opt_s")}</small></span><span class="opt-p">${j.quote_only ? "" : `<small>${t("from_lbl")}</small>`}<b>${money(j.quote_only ? j.market_price : fromPrice(j))}</b></span></button>` : `<button class="chip" data-j="${j.id}">${esc(jtName(j))}</button>`;
    const [addrRes, techMap] = await Promise.all([
      sb.from("addresses").select("*").eq("user_id", S.profile.id).order("created_at", { ascending: false }),
      prefTech ? profilesMap([prefTech]) : Promise.resolve({}),
      loadSuppliers(),
    ]);
    const addrs = addrRes.data || [];
    const pt = prefTech ? techMap[prefTech] : null;
    render(`
      <div class="map-top"><div id="nmap" style="height:100%"></div>
        <div class="center-pin"><svg viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6" fill="#fff" stroke="none"/></svg></div>
        <button class="locate-btn" id="me">${ic("locate")}</button>
        <div class="near-pill hidden" id="nearPill">${ic("tools", "xs")}<span id="nearPillTxt"></span></div>
      </div>
      <div class="sheet">
        <div class="grab"></div>
        <div class="row" style="margin-bottom:6px">${backBtn("#/")}${svcIcon(service, "li-ic")}<h3 class="grow" style="font-size:19px">${svcName(service)}</h3>${quoteJob ? `<span class="hidden" id="gChip">${guaranteeChip()}</span>` : service === "cleaning" ? "" : guaranteeChip()}</div>
        ${pt ? `<div class="rebook-banner">${avatar(pt)}<div class="grow"><b>${esc(pt.full_name)}</b> ${verifiedTag(pt)}<div class="muted small">${t("rebook_with", { n: firstName(pt.full_name) })}</div></div></div>` : ""}
        ${addrs.length ? `<div class="addr-chips">${addrs.map((a) => `<button class="chip addr" data-id="${a.id}">${ic("home", "xs")} ${esc(a.label || a.address.slice(0, 18))}</button>`).join("")}</div>` : ""}
        <div class="muted small">${t("move_map")}</div>
        <label>${t(bigCards ? "q_pick" : "job_type")}</label>
        <div id="jobs">
          <div class="chips ${bigCards ? "opts" : ""}">${repJobs.map(chip).join("")}</div>
          <div class="job-desc hidden" id="jobDesc"></div>
        </div>
        ${quoteJob ? `<div id="quoteBox" class="hidden">${quoteCard("customer", quoteJob.market_price)}</div>` : ""}
        <div id="qtyBox" style="display:none">
          <label id="qtyLbl"></label>
          <div class="stepper qty"><button id="qm">−</button><input id="qty" type="number" inputmode="numeric" min="1" value="1"/><button id="qp">+</button></div>
          <button class="unsure-btn" id="unsure" type="button">${ic("help", "xs")} ${t("qty_unsure")}</button>
          <div class="muted xsmall" id="qtyNote">${t("qty_note")}</div>
        </div>
        <div id="factors"></div>
        <div id="units"></div>
        <label>${t("when")}</label>
        <div class="seg" id="when">${WHENS.filter((k) => !(k === "today" && todayOver())).map((k) => `<button data-w="${k}" class="${k === when ? "on" : ""}">${t("when_" + k)}</button>`).join("")}</div>
        <div class="slot-box" id="slotBox"><div class="muted xsmall" style="margin:8px 2px 0">${t("slot_q")}</div><div class="chips slots" id="slots"></div></div>
        <div class="card price-card" id="priceCard" style="margin-top:14px;display:none">
          <div class="row between"><span class="muted">${t("market_avg")}</span><span class="strike" id="mk"></span></div>
          <div class="center" style="margin-top:8px"><div class="muted small" id="priceLbl">${t("service_price")}</div></div>
          <div class="price-one" id="pv"></div>
          <div class="center" style="margin-top:6px"><span class="save" id="sv"></span></div>
          <div class="muted small center" style="margin-top:6px">${t(service === "cleaning" ? "clean_price" : "price_one_note")}</div>
          <div class="muted xsmall center ${service === "cleaning" ? "hidden" : ""}" id="scopeNote" style="margin-top:4px">${t("price_scope_note")}</div>
          <div id="incExc"></div>
          ${!FREE() && Number(S.profile.credit) > 0 ? `<label class="switch slim" style="margin-top:12px"><span class="toggle sm"><input type="checkbox" id="uc" checked/><i></i></span><span class="grow small">${ic("gift", "xs")} ${t("use_credit", { n: money(S.profile.credit) })}</span></label>` : ""}
        </div>
        <div id="inspect"></div>
        ${service === "appliances" ? `<label>${t("brand_l")}</label><input id="brand" placeholder="${t("brand_ph")}" maxlength="80" />` : ""}
        <label>${t("describe")}</label>
        <textarea id="desc" placeholder="${t("ph_" + service) !== "ph_" + service ? t("ph_" + service) : t("describe_ph")}"></textarea>
        <div id="sugg"></div>
        <label>${t(service === "cleaning" ? "media_opt" : "media_t_req")}</label>
        <div class="muted small" style="margin-bottom:6px">${t(service === "cleaning" ? "media_sub_cl" : "media_sub")}</div>
        <div class="photos"><label class="photo-add wide" for="vidf" style="margin:0" id="vidLbl">${ic("play")}<span id="vidTxt">${t("video_add")}</span></label></div>
        <input id="vidf" type="file" accept="video/*" class="hidden" />
        <div class="photos" id="prev"><label class="photo-add wide" for="phf" style="margin:0">${ic("camera")}<span>${t(service === "cleaning" ? "add_photo_cl" : "add_photo")}</span></label></div>
        <input id="phf" type="file" accept="image/*" multiple class="hidden" />
        <label>${t("address")}</label>
        <div class="street-box">${ic("pin", "sm")}<input id="street" placeholder="${t("street_ph")}" /><span class="street-spin hidden" id="streetSpin"></span></div>
        <input id="addr" class="addr-details" placeholder="${t("details_ph")}" />
        <label class="switch slim" style="margin-top:10px"><span class="toggle sm"><input type="checkbox" id="saveAddr"/><i></i></span><span class="grow small">${t("save_address")}</span></label>
        <input id="addrLbl" placeholder="${t("addr_label_ph")}" style="display:none;margin-top:8px"/>
        <div class="muted small" id="partsNote" style="margin-top:12px">${t(service === "cleaning" ? "clean_note" : "parts_note")}</div>
        <div class="sticky-cta"><button class="btn" id="send">${t("find_tech")}</button></div>
      </div>`, true);

    const map = makeMap($("#nmap"), S.lastLoc || CAIRO, S.lastLoc ? 17 : 12, { gmaps: () => { const c = map.getCenter(); return gmPlace([c.lat, c.lng]); } });
    let located = !!S.lastLoc;
    const locate = (silent) => getPosition().then((l) => { located = true; map.setView(l, 17); }).catch((e) => { if (!silent) toast(errMsg(e), true); });
    $("#me").onclick = () => locate(false);
    if (!S.lastLoc) locate(true);
    map.on("movestart", () => { located = true; });
    // street name from the map pin; the customer adds building, floor and flat
    let streetEdited = false, fromSaved = false, geoT = null, geoN = 0;
    $("#street").oninput = () => { streetEdited = true; };
    const fillStreet = async () => {
      if (streetEdited || fromSaved) return;
      const c = map.getCenter(), n = ++geoN;
      $("#streetSpin").classList.remove("hidden");
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 6000);
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&accept-language=${LANG === "en" ? "en" : "ar"}&lat=${c.lat}&lon=${c.lng}`, { signal: ctl.signal });
        clearTimeout(tm);
        const j = await res.json(), a = j.address || {};
        const parts = [a.road || a.pedestrian || a.residential, a.neighbourhood || a.suburb || a.quarter, a.city_district || a.city || a.town || a.state]
          .filter(Boolean).filter((x, i, arr) => arr.indexOf(x) === i);
        if (n === geoN && !streetEdited && !fromSaved && parts.length) $("#street").value = parts.join(LANG === "en" ? ", " : "، ");
      } catch (e) { /* the customer can type it */ }
      if (n === geoN) $("#streetSpin").classList.add("hidden");
    };
    map.on("moveend", () => { clearTimeout(geoT); geoT = setTimeout(fillStreet, 700); });
    setTimeout(fillStreet, 900);
    // available technicians of this trade near the pin (approximate positions), nearest first
    let nearT = null, nearN = 0, nearLayer = L.layerGroup().addTo(map);
    const loadNear = () => {
      if (!located) return;
      const c = map.getCenter(), n = ++nearN;
      sb.rpc("nearby_pros", { p_service: service, p_job: jt ? jt.id : null, p_lat: c.lat, p_lng: c.lng }).then(({ data }) => {
        if (n !== nearN || !S.maps.includes(map)) return;
        const list = data || [];
        nearLayer.clearLayers();
        list.forEach((p) => L.marker([p.lat, p.lng], { icon: pinIcon("tools", "#0EA371"), interactive: false }).addTo(nearLayer));
        const k = list.length ? num(Number(list[0].km)) : "";
        const c = LANG === "ar" ? cnt("techs", list.length) : `${num(list.length)} pros`;
        $("#nearPillTxt").textContent = !list.length ? t("near_pre_none") : list.length === 1 ? t("near_pre_one", { k }) : t("near_pre", { c, k });
        $("#nearPill").classList.remove("hidden");
      }).catch(() => {});
    };
    map.on("moveend", () => { clearTimeout(nearT); nearT = setTimeout(loadNear, 600); });
    setTimeout(loadNear, 1000);
    S.reloadNear = loadNear;

    $$(".addr").forEach((b) => (b.onclick = () => {
      const a = addrs.find((x) => x.id === b.dataset.id);
      if (!a) return;
      fromSaved = true;
      map.setView([a.lat, a.lng], 17); located = true;
      $("#street").value = a.address; $("#addr").value = "";
      $$(".addr").forEach((x) => x.classList.toggle("on", x === b));
    }));
    $("#saveAddr").onchange = () => { $("#addrLbl").style.display = $("#saveAddr").checked ? "" : "none"; };
    if ($("#uc")) $("#uc").onchange = () => { useCredit = $("#uc").checked; };

    const lineMarket = (l) => { const j = jobType(l.j); return Math.max((Number(j.base_fee || 0) + Number(j.market_price)) * factorMult(j, l.a) + factorAdd(j, l.a), minFor(j, l.a)); };
    const market = () => {
      if (!units) return fairMarket(jt, qty, answers, when).market;
      const sum = units.reduce((s, l) => s + lineMarket(l), 0);
      return Math.round(sum * (isUrgent(jt, when) ? 1 + urgPct() / 100 : 1) / 10) * 10;
    };
    const drawInspect = () => {
      const j = units ? reqJob({ lines: units, job_type_id: units[0].j }) : jt;
      $("#inspect").innerHTML = checklist(j).length ? `<details class="card inspect-prev"><summary><div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><b>${t("inspect_preview")}</b><div class="muted small">${t("inspect_preview_sub")}</div></div>${ic("chev", "sm chev-d")}</div></summary>${checklistBlock(j, false)}</details>` : "";
    };
    const drawUnits = () => {
      if (!units) { $("#units").innerHTML = ""; return; }
      $("#units").innerHTML = `<div class="fq-box units-box"><div class="fq-h">${t("fq_title")}</div>
        ${units.map((u, i) => { const uj = jobType(u.j); return `<div class="unit-card">
          <div class="row between unit-h"><b>${t("device_n", { n: num(i + 1) })}</b>${units.length > 1 ? `<button type="button" class="unit-x" data-u="${i}">${ic("close", "xs")} ${t("dev_remove")}</button>` : ""}</div>
          <div class="fq"><div class="fq-q">${t("dev_service")}</div>
            <div class="seg wrap" data-u="${i}" data-f="j">${multiJobs.map((m) => `<button type="button" data-v="${m.id}" class="${m.id === u.j ? "on" : ""}">${esc(jtName(m))}</button>`).join("")}</div></div>
          ${jtFactors(uj).map((f) => `<div class="fq"><div class="fq-q">${esc(fQ(f))}</div>
            <div class="seg wrap" data-u="${i}" data-k="${esc(f.k)}">${f.o.map((o, k) => `<button type="button" data-v="${k}" class="${k === optIdx(f, u.a) ? "on" : ""}">${esc(fText(o))}</button>`).join("")}</div></div>`).join("")}
        </div>`; }).join("")}
        ${units.length < 10 ? `<button type="button" class="add-dev" id="addDev">${ic("plus", "xs")} ${t("dev_add")}</button>` : ""}
        <div class="muted xsmall" style="margin-top:8px">${t("dev_note")}</div></div>`;
      const changed = () => { jt = jobType(units[0].j); $$("#jobs .chip").forEach((x) => x.classList.toggle("on", Number(x.dataset.j) === jt.id)); drawUnits(); drawInspect(); price = 0; showPrice(); };
      $$("#units .seg").forEach((g) => $$("button", g).forEach((b) => (b.onclick = () => {
        const u = units[Number(g.dataset.u)], v = Number(b.dataset.v);
        if (g.dataset.f === "j") u.j = v; else u.a = { ...u.a, [g.dataset.k]: v };
        changed();
      })));
      $$("#units .unit-x").forEach((b) => (b.onclick = () => { units.splice(Number(b.dataset.u), 1); changed(); }));
      if ($("#addDev")) $("#addDev").onclick = () => { units.push({ j: units[units.length - 1].j, a: {} }); changed(); setTimeout(() => { const c = $$("#units .unit-card"); c[c.length - 1].scrollIntoView({ block: "center", behavior: "smooth" }); }, 50); };
    };
    const drawBasis = () => {
      const fm = fairMarket(jt, qty, answers, when), u = unitOf(jt), lines = [];
      if (Number(jt.base_fee) > 0) lines.push(`<div class="row between"><span>${t("basis_visit")}</span><b>${money(jt.base_fee)}</b></div>`);
      lines.push(`<div class="row between"><span>${t("basis_unit")}</span><b>${money(unitRate(jt, answers))}${u !== "job" ? " / " + uLabel(jt) : ""}</b></div>`);
      if (u !== "job") lines.push(`<div class="row between"><span>${t("basis_qty")}</span><b>${num(qty)} ${uLabel(jt)}</b></div>`);
      jtFactors(jt).forEach((f) => { const o = f.o[optIdx(f, answers)], m = Number(o.m); if (m !== 1) lines.push(`<div class="row between"><span>${esc(fText(o))}</span><b dir="ltr">${m > 1 ? "+" : "−"}${num(Math.round(Math.abs(m - 1) * 100))}%</b></div>`); });
      if (isUrgent(jt, when)) lines.push(`<div class="row between"><span>${t("basis_urgent")}</span><b dir="ltr">+${num(urgPct())}%</b></div>`);
      if (fm.minApplied) lines.push(`<div class="row between"><span>${t("basis_min")}</span><b>${money(fm.min)}</b></div>`);
      lines.push(`<div class="row between basis-total"><span>${t("market_avg")}</span><b>${money(fm.market)}</b></div>`);
      lines.push(`<div class="muted xsmall" style="margin-top:6px">${t("fair_note")}</div>`);
      $("#basis").innerHTML = lines.join("");
    };
    const drawFactors = () => {
      const fs = jtFactors(jt);
      $("#factors").innerHTML = fs.length ? `<div class="fq-box"><div class="fq-h">${t("fq_title")}</div>${fs.map((f) => `
        <div class="fq"><div class="fq-q">${esc(fQ(f))}</div>
          <div class="seg wrap" data-k="${esc(f.k)}">${f.o.map((o, i) => `<button data-i="${i}" class="${i === optIdx(f, answers) ? "on" : ""}">${esc(fText(o))}</button>`).join("")}</div></div>`).join("")}</div>` : "";
      $$("#factors .seg").forEach((g) => $$("button", g).forEach((b) => (b.onclick = () => {
        answers[g.dataset.k] = Number(b.dataset.i);
        $$("button", g).forEach((x) => x.classList.toggle("on", x === b));
        price = 0; showPrice();
      })));
    };
    const showPrice = () => {
      if (!jt) return;
      if (quoteJob) {
        const q = !!jt.quote_only;
        $("#quoteBox").classList.toggle("hidden", !q); $("#gChip").classList.toggle("hidden", q);
        $("#partsNote").textContent = t(q ? "q_card_n" : "parts_note"); $("#send").textContent = t(q ? "q_cta" : "find_tech");
      }
      if (jt.quote_only) { price = Number(jt.market_price); $("#priceCard").style.display = "none"; return; }
      const ap = market(), mk = shownMarket(ap);
      price = ap;
      // unknown quantity: per-unit rule and the inspection fee, shown before booking
      const measured = !!(unsure && !units && unitOf(jt) !== "job");
      $("#qtyNote").innerHTML = measured ? `<div class="parts-done" style="margin-top:8px">${ic("list", "sm")}<div class="grow small">${t("qty_unsure_rule", { p: money(unitRate(jt, answers)), u: esc(uLabel(jt)), f: money(Math.min(Number(S.settings.inspection_fee ?? 150), ap)) })}</div></div>` : t("qty_note_plain");
      $("#priceLbl").textContent = t(measured ? "price_from_lbl" : "service_price");
      if ($("#scopeNote")) $("#scopeNote").style.display = measured ? "none" : "";
      if ($("#incExc")) $("#incExc").innerHTML = units ? "" : incExcHtml(jt);
      $("#priceCard").style.display = "";
      $("#mk").textContent = money(mk);
      $("#pv").innerHTML = money(price);
      $("#sv").innerHTML = mk > price ? `${ic("check", "sm")} ${t("you_save", { n: money(mk - price) })}` : "";

    };
    const stepAmt = () => (price >= 1000 ? 50 : 10);
    $$("#jobs .chip").forEach((b) => (b.onclick = () => {
      jt = jobType(Number(b.dataset.j)); price = 0; answers = {}; if (S.reloadNear) S.reloadNear();
      $$("#jobs .chip").forEach((x) => x.classList.toggle("on", x === b));
      const jd = (LANG === "en" ? jt.desc_en : jt.desc_ar) || "";
      $("#jobDesc").textContent = jd; $("#jobDesc").classList.toggle("hidden", !jd);
      unsure = false; if ($("#unsure")) $("#unsure").classList.remove("on");
      const u = unitOf(jt);
      $("#qtyBox").style.display = u === "job" ? "none" : "";
      if (u !== "job") {
        $("#qtyLbl").textContent = qLabel(jt);
        qty = u === "m2" ? 10 : u === "m" ? 5 : 1; $("#qty").value = qty;
        $("#qty").max = jt.qty_max || 1000; $("#qty").step = 1;
        $("#qtyNote").textContent = t("qty_note_plain");
        $("#unsure").innerHTML = `${ic("help", "xs")} ${t(u === "m2" ? "qty_unsure_area" : u === "m" ? "qty_unsure_len" : "qty_unsure")}`;
      }
      else qty = 1;
      if (isMulti(jt)) {
        if (units) units[0].j = jt.id; else units = [{ j: jt.id, a: {} }];
        $("#qtyBox").style.display = "none"; $("#factors").innerHTML = "";
      } else { units = null; drawFactors(); }
      drawUnits(); drawInspect();
      showPrice();
    }));
    const setQty = (v) => {
      const mx = Number(jt && jt.qty_max) || 1000;
      // counted items are whole numbers; any fraction of a metre is charged as a full metre
      qty = Math.max(1, Math.min(mx, (jt && isCount(jt) ? Math.round(v) : Math.ceil(Number(v) - 1e-9)) || 1));
      $("#qty").value = qty; price = 0; showPrice();
    };
    $("#unsure").onclick = () => {
      unsure = !unsure; $("#unsure").classList.toggle("on", unsure);
      if (unsure) setQty(1);
      showPrice();
    };
    $("#qm").onclick = () => setQty(qty - 1);
    // suggestions from the description: tap one to choose that item and quantity
    let suggT = null;
    const drawSugg = () => {
      const list = suggestFromText($("#desc").value, service).filter((x) => !(jt && jt.id === x.j.id && (units || qty === x.qty)));
      $("#sugg").innerHTML = list.length ? `<div class="parts-done" style="display:block;margin-top:8px"><b class="small">${ic("sparkle", "xs")} ${t("sugg_t")}</b>
        ${list.map((x, i) => { const many = unitOf(x.j) !== "job" && !isMulti(x.j); const p = fairMarket(x.j, many ? x.qty : 1, {}, when).market;
          return `<button type="button" class="row between sugg-row" data-i="${i}" style="width:100%;background:#fff;border:0;border-radius:10px;padding:10px 12px;margin-top:8px;cursor:pointer;text-align:start">
            <span class="grow"><b>${esc(jtName(x.j))}</b>${many ? `<div class="muted xsmall">${num(x.qty)} ${esc(uLabel(x.j))}</div>` : ""}</span><b>${money(p)}</b></button>`; }).join("")}
        <div class="muted xsmall" style="margin-top:6px">${t("sugg_note")}</div></div>` : "";
      $$("#sugg .sugg-row").forEach((b) => (b.onclick = () => {
        const x = list[Number(b.dataset.i)];
        const chip = $(`#jobs .chip[data-j="${x.j.id}"]`); if (chip) chip.click();
        if (unitOf(x.j) !== "job" && !isMulti(x.j)) setQty(x.qty);
        drawSugg();
      }));
    };
    $("#desc").addEventListener("input", () => { clearTimeout(suggT); suggT = setTimeout(drawSugg, 300); });
    $("#qp").onclick = () => setQty(qty + 1);
    $("#qty").onchange = () => setQty(Number($("#qty").value));
    const drawSlots = () => {
      $("#slotBox").classList.toggle("hidden", when === "now");
      const ok = SLOTS.filter((k) => slotOpen(k, when));
      if (!ok.includes(slot)) slot = ok[0] || null;
      $("#slots").innerHTML = ok.map((k) => `<button class="chip ${k === slot ? "on" : ""}" data-s="${k}">${t("slot_" + k)}</button>`).join("");
      $$("#slots .chip").forEach((b) => (b.onclick = () => { slot = b.dataset.s; $$("#slots .chip").forEach((x) => x.classList.toggle("on", x.dataset.s === slot)); }));
    };
    drawSlots();
    $$("#when button").forEach((b) => (b.onclick = () => { when = b.dataset.w; drawSlots(); $$("#when button").forEach((x) => x.classList.toggle("on", x === b)); if (jt) { price = 0; showPrice(); } }));
    if (pre) { const pb = $(`#jobs .chip[data-j="${pre.id}"]`); if (pb) { pb.click(); setTimeout(() => pb.scrollIntoView({ block: "center", behavior: "smooth" }), 300); } }
    let vfile = null;
    $("#vidf").onchange = () => {
      const f = $("#vidf").files[0]; if (!f) return;
      if (f.size > 50 * 1024 * 1024) { toast(t("e_video_big"), true); return; }
      const v = document.createElement("video"); v.preload = "metadata";
      v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); if (v.duration > 32) { toast(t("e_video_long"), true); vfile = null; $("#vidTxt").textContent = t("video_add"); return; } vfile = f; $("#vidTxt").textContent = t("video_added"); };
      v.onerror = () => { vfile = f; $("#vidTxt").textContent = t("video_added"); };
      v.src = URL.createObjectURL(f);
    };
    $("#phf").onchange = () => {
      files.length = 0;
      Array.from($("#phf").files).slice(0, 3).forEach((f) => files.push(f));
      $("#prev").innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" />`).join("") + `<label class="photo-add" for="phf" style="margin:0">${ic("camera")}</label>`;
    };
    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const typed = $("#desc").value.trim();
      if (!jt) throw new Error(t("e_job"));
      const extra = unsure ? ` (${t("qty_unsure_tag")})` : "";
      const brand = $("#brand") ? $("#brand").value.trim() : "";
      const what = units ? "" : jt ? jtName(jt) : "";
      const description = ((brand ? `${t("brand_tag")}: ${brand}. ` : "") + (typed || what) + (units ? "" : extra)).trim();
      const needMedia = (units ? units.map((u) => jobType(u.j)) : [jt]).some((j) => j && j.media_required !== false);
      if (needMedia && !files.length && !vfile) throw new Error(t("e_media"));
      if (!located) throw new Error(t("e_loc"));
      if (when !== "now" && !slot) { $("#slotBox").scrollIntoView({ block: "center", behavior: "smooth" }); throw new Error(t("e_slot")); }
      const street = $("#street").value.trim(), details = $("#addr").value.trim();
      if (!street && !details) throw new Error(t("e_addr"));
      if (!details && !fromSaved) { $("#addr").focus(); throw new Error(t("e_details")); }
      const address = [street, details].filter(Boolean).join(LANG === "en" ? ", " : "، ");
      const c = map.getCenter();
      const btn = $("#send");
      btn.textContent = t("sending");
      try {
        const photos = [];
        for (let i = 0; i < files.length; i++) photos.push(publicUrl(await upload("photos", files[i], "p" + i)));
        let video_path = null;
        if (vfile) {
          const ext = /quicktime/.test(vfile.type) ? "mov" : /webm/.test(vfile.type) ? "webm" : "mp4";
          video_path = `${S.profile.id}/${Date.now()}.${ext}`;
          const { error: ve } = await sb.storage.from("videos").upload(video_path, vfile, { contentType: vfile.type || "video/mp4" });
          if (ve) throw ve;
        }
        const row = { video_path,
          customer_id: S.profile.id, service, job_type_id: units ? units[0].j : jt.id, description, photos, quantity: units ? units.length : qty, answers: units ? units[0].a : answers,
          lines: units ? units.map((u) => ({ j: u.j, a: u.a })) : null,
          lat: c.lat, lng: c.lng, address, when_text: when, time_slot: when === "now" ? null : slot, offered_price: price, use_credit: useCredit && Number(S.profile.credit) > 0,
          qty_unsure: !!(unsure && !units && jt && unitOf(jt) !== "job"),
        };
        if (!units && jtFactors(jt).some((f) => f.k === "AREA")) row.in_compound = Number(answers.AREA || 0) === 0;
        if (prefTech) row.preferred_tech = prefTech;
        const { data, error } = await sb.from("requests").insert(row).select().single();
        if (error) throw error;
        if ($("#saveAddr").checked) await sb.from("addresses").insert({ user_id: S.profile.id, label: $("#addrLbl").value.trim(), address, lat: c.lat, lng: c.lng });
        location.hash = "#/req/" + data.id;
      } catch (err) { btn.textContent = t(jt && jt.quote_only ? "q_cta" : "find_tech"); throw err; }
    });
  }

  // -------- live tracking panel (customer) --------
  function mountTracking(r, tp) {
    const home = [r.lat, r.lng];
    let lastPosRef = null;
    const map = makeMap($("#tmap"), home, 14, { gmaps: () => lastPosRef ? gmRoute(home, lastPosRef) : gmPlace(home) });
    L.marker(home, { icon: pinIcon("home", "#0B1526") }).addTo(map);
    let car = null, route = null, layers = [], lastRouteAt = 0, lastPos = null, alerted = { near: false, arrived: false };
    const eta = $("#eta"), banner = $("#tbanner");
    const setBanner = (kind) => {
      if (!banner) return;
      banner.className = "t-banner " + (kind || "");
      banner.innerHTML = kind === "arrived" ? `${ic("pin", "sm")} ${t("tech_arrived")}` : kind === "near" ? `${ic("clock", "sm")} ${t("tech_near")}` : "";
    };
    if (r.status === "arrived") setBanner("arrived");
    const update = async (pos, ts) => {
      const first = !car;
      if (!car) { car = L.marker(pos, { icon: carIcon(), zIndexOffset: 500 }).addTo(map); }
      else { rotateCar(car, bearing(lastPos || pos, pos)); glide(car, pos); }
      lastPos = pos; lastPosRef = pos;
      const moved = route ? dKm(route.origin, pos) : Infinity;
      const rem0 = route && remaining(route, pos);
      if (!route || (rem0 && rem0.off > 0.12) || moved > 0.6 || Date.now() - lastRouteAt > 90000) {
        lastRouteAt = Date.now();
        route = await fetchRoute(pos, home);
        layers = drawRoute(map, route.coords, layers);
        if (first) map.fitBounds(L.latLngBounds([pos, home]), { padding: [50, 50] });
      }
      const rem = remaining(route, pos) || { km: dKm(pos, home), min: 1 };
      const straight = dKm(pos, home);
      if (eta) {
        eta.innerHTML = r.status === "arrived" || straight < 0.08
          ? `<span class="eta-big">${ic("pin", "sm")}</span><span>${t("tech_arrived")}</span>`
          : `<span class="eta-big">${digits(rem.min)}<small>${minW(rem.min)}</small></span><span class="muted small">${fmtDist(rem.km)}${route.ok ? "" : " • " + t("route_approx")}</span><span class="live-tag">${t("live")}</span>`;
      }
      if (r.status !== "arrived") {
        if (straight < 0.15 && !alerted.arrived) { alerted.arrived = true; setBanner("arrived"); beep(); }
        else if ((rem.min <= 3 || straight < 0.8) && !alerted.near && !alerted.arrived) { alerted.near = true; setBanner("near"); beep(); }
      }
      if ($("#lastfix")) $("#lastfix").textContent = fmtTime(ts || Date.now());
    };
    if (tp.lat != null) update([tp.lat, tp.lng]);
    else if (eta) eta.innerHTML = `<span class="muted small">${t("tracking_wait")}</span>`;
    // fast path: 5-second broadcast from the technician's phone
    const chs = [];
    chs.push(sb.channel("track-" + r.id, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "pos" }, ({ payload }) => { if (payload && payload.lat != null) update([payload.lat, payload.lng], payload.ts).catch(console.error); })
      .subscribe());
    chs.forEach((c) => S.channels.push(c));
    // fallback: DB position (saved every ~20 s), in case the live stream drops
    const poll = setInterval(async () => {
      const n = (await profilesMap([tp.id]))[tp.id];
      if (n && n.lat != null && (!lastPos || dKm(lastPos, [n.lat, n.lng]) > 0.03)) update([n.lat, n.lng]).catch(console.error);
    }, 20000);
    S.timers.push(poll);
    $("#recenter") && ($("#recenter").onclick = () => { if (lastPos) map.fitBounds(L.latLngBounds([lastPos, home]), { padding: [50, 50] }); });
    return () => { clearInterval(poll); chs.forEach((c) => { sb.removeChannel(c); S.channels = S.channels.filter((x) => x !== c); }); if (car && car._glide) cancelAnimationFrame(car._glide); };
  }

  async function chatBadge(reqId) {
    const seen = localStorage.getItem("chatSeen-" + reqId) || "1970-01-01";
    const { count } = await sb.from("messages").select("id", { count: "exact", head: true }).eq("request_id", reqId).neq("sender_id", S.profile.id).gt("created_at", seen);
    const el = $("#chatN");
    if (el) { el.textContent = count ? num(count) : ""; el.classList.toggle("hidden", !count); }
  }

  async function viewCustomerRequest(id) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    await loadSuppliers();
    let seen = null, busy = false, lastStatus = null, disposeTrack = null;

    const draw = async () => {
      if (busy) return; busy = true;
      try {
        const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
        if (error) throw error;
        // keep the live map alive while nothing structural changed
        if (lastStatus === r.status && LIVE.includes(r.status) && $("#tmap")) return;
        lastStatus = r.status;
        if (disposeTrack) { disposeTrack(); disposeTrack = null; }
        S.maps.forEach((m) => m.remove()); S.maps = [];
        const jt = reqJob(r);
        const head = `
          <div class="row" style="margin-bottom:12px">
            ${backBtn("#/my")}${svcIcon(r.service, "li-ic")}
            <div class="grow"><h3>${esc(jobName(r))}</h3><div class="muted small">${timeAgo(r.created_at)} • ${whenText(r)}${qtyText(r) ? " • " + qtyText(r) : ""}</div></div>
            ${r.status === "open" && searchDeadline(r) <= Date.now() ? `<span class="badge amber">${t("search_ended")}</span>` : badge(r.status)}
          </div>${reqLines(r) && r.status !== "cancelled" ? `<div class="card dev-card">${answersHtml(r)}</div>` : ""}`;

        if (r.status === "open") {
          const { data: offers } = await sb.from("offers").select("*").eq("request_id", id).eq("status", "pending").order("price");
          const live = (offers || []).filter((o) => offerDeadline(o) > Date.now());
          const ids = new Set(live.map((o) => o.id));
          if (seen && [...ids].some((x) => !seen.has(x))) { beep(); toast(t("new_offer")); }
          seen = ids;
          const techs = await profilesMap(live.map((o) => o.technician_id));
          const deadline = searchDeadline(r);
          const timeUp = deadline <= Date.now();
          const elapsed = Date.now() - new Date(r.search_started_at || r.created_at).getTime();
          if (r.preferred_tech && !r.others_notified && !live.length && elapsed > 120000) sb.rpc("open_to_all", { p_request: id }).then(() => {}, () => {});
          const room = r.market_price ? Number(r.market_price) - Number(r.offered_price) : 100;
          let body = head;

          if (live.length) {
            body += `<div class="row between" style="margin:4px 0 10px">
              <h2 style="margin:0">${tc("offers_n", "offers", live.length)}</h2>
              <span class="muted small">${t(r.quote_only ? "q_fee" : "your_fare")} <b>${money(r.offered_price)}</b></span></div>`;
            body += live.map((o, i) => {
              const tp = techs[o.technician_id] || {};
              const below = Number(r.offered_price) - Number(o.price);
              const above = Number(o.price) - Number(r.offered_price);
              return `<div class="card offer ${i === 0 ? "best" : ""}" data-deadline="${offerDeadline(o)}" data-total="${OFFER_SEC * 1000}">
                ${i === 0 && live.length > 1 ? `<div class="best-tag">${t("best")}</div>` : ""}
                <div class="row top">
                  <a href="#/tech/${tp.id}">${avatar(tp)}</a>
                  <div class="grow">
                    <h3><a href="#/tech/${tp.id}" class="plain">${esc(tp.full_name || t("technician"))}</a> ${verifiedTag(tp)}</h3>
                    <div class="small nowrap">${stars(tp.rating_avg, tp.rating_count)} • ${nJobs(tp.jobs_count)}</div>
                    ${tp.years_exp ? `<div class="muted small">${tc("years_exp", "years", tp.years_exp)}</div>` : ""}
                    <div class="muted small">${r.when_text === "now" ? `${ic("clock", "sm")} ${t("arrives_in", { n: num(o.eta_minutes), u: minW(o.eta_minutes) })}` : `${ic("calendar", "sm")} ${t("comes_at", { w: whenText(r) })}`}</div>
                  </div>
                  <div style="text-align:end"><div class="price-lg">${money(o.price)}</div>
                    ${r.quote_only ? `<div class="save small">${t("q_offer_ok")}</div>` : below > 0 ? `<div class="save small">${t("below_yours", { n: money(below) })}</div>` : above > 0 ? `<div class="above small">${t("above_yours", { n: money(above) })}</div>` : `<div class="save small">${t("same_yours")}</div>`}
                    <div class="cd-pill">${t("offer_valid")} <span class="cd-time"></span></div></div>
                </div>
                <div class="actions">
                  <button class="btn ghost decline" data-id="${o.id}">${t("decline")}</button>
                  <button class="btn accept" data-id="${o.id}" data-p="${o.price}" data-n="${esc(tp.full_name || "")}">${t("accept")}</button>
                </div>
                <div class="cd-track"></div><div class="cd-bar"></div>
              </div>`;
            }).join("");
            if (!timeUp) body += `<div class="still-searching"><span class="pulse-dot"></span> ${t("still_searching")}</div>`;
          } else if (!timeUp) {
            body += `
              <div class="card center">
                ${ring(deadline, SEARCH_SEC * 1000, t("time_left"))}
                <h3><span class="pulse-dot"></span> ${t("searching")}</h3>
                <div class="muted small">${t("searching_sub")}</div>
                <div class="divider"></div>
                <div class="near-wrap"><div id="nearMap" class="near-map"></div><div class="near-txt" id="nearTxt">${t("near_looking")}</div><div class="near-km">${ic("radar", "xs")} ${r.city ? t("near_city", { c: esc(r.city) }) : t("near_city_any")}</div></div>
                <div class="row between"><span class="muted">${t(r.quote_only ? "q_fee" : "service_price")}</span><span class="price brand">${money(r.offered_price)}</span></div>
                <div class="muted xsmall" style="margin-top:10px">${t(r.quote_only ? "q_search_rule" : "search_rule")}</div>
              </div>`;
          } else {
            const opts = [0];
            body += `
              <div class="card center">
                <div class="times-up-ic">${ic("clock", "lg")}</div>
                <h3>${t("times_up")}</h3>
                <div class="muted small">${t("times_up_sub")}</div>
                ${opts.map((n, i) => `<button class="btn ${i === opts.length - 1 ? "" : "light"} again" data-n="${n}">${t(r.quote_only ? "q_again" : "search_again_same")}</button>`).join("")}
                ${r.notify_when_free ? `<div class="parts-done ok" style="text-align:start">${ic("bell", "sm")}<b class="grow">${t("notify_on")}</b></div>`
                  : `<button class="btn light" id="notifyFree">${ic("bell", "sm")} ${t("notify_free")}</button>`}
              </div>`;
          }
          body += `<button class="btn link" id="cancel">${t("cancel_req")}</button>`;
          render(body);
          if ($("#nearMap")) {
            // show the customer that real technicians are around while we search
            const nm = makeMap($("#nearMap"), [r.lat, r.lng], 11, { dragging: false, scrollWheelZoom: false, touchZoom: false, doubleClickZoom: false, zoomControl: false });
            L.marker([r.lat, r.lng], { icon: pinIcon("home", "#0B1526") }).addTo(nm);
            const nc = S.nearCache && S.nearCache.id === r.id && Date.now() - S.nearCache.at < 30000 ? S.nearCache.list : null;
            (nc ? Promise.resolve(nc) : sb.rpc("nearby_techs", { p_request: r.id }).then(({ data }) => { S.nearCache = { id: r.id, at: Date.now(), list: data || [] }; return data || []; }))
              .then((list) => {
                if (!S.maps.includes(nm)) return;
                list.forEach((p) => L.marker([p.lat, p.lng], { icon: pinIcon("tools", "#0EA371") }).addTo(nm));
                if (list.length) nm.fitBounds(L.latLngBounds([[r.lat, r.lng], ...list.map((p) => [p.lat, p.lng])]), { padding: [24, 24], maxZoom: 15 });
                const tx = $("#nearTxt");
                if (tx) tx.textContent = list.length ? (list.length === 1 ? t("near_one") : tc("near_n", "techs", list.length)) + " · " + t("near_closest", { k: num(Number(list[0].km)) }) : t("near_none");
              }).catch(() => {});
          }
        } else if (r.status !== "cancelled") {
          const [tpm, tPhone] = await Promise.all([profilesMap([r.technician_id]), getContact(r.id, r.status)]);
          const tp = tpm[r.technician_id] || {};
          const live = LIVE.includes(r.status);
          const gEnd = guaranteeEnd(r);
          const cash = Number(r.final_price) - Number(r.credit_used || 0) + partsDue(r);
          let body = head;
          if (live) body += `
            <div class="track-wrap">
              <div id="tmap" class="map track-map"></div>
              <div id="tbanner" class="t-banner"></div>
              <div class="eta-chip" id="eta"></div>
              <button class="recenter" id="recenter">${ic("locate", "sm")}</button>
            </div>`;
          body += `
            <div class="card">
              <div class="row top">
                <a href="#/tech/${tp.id}">${avatar(tp, "lg")}</a>
                <div class="grow"><h3><a class="plain" href="#/tech/${tp.id}">${esc(tp.full_name || t("technician"))}</a> ${verifiedTag(tp)}</h3>
                  <div class="small">${stars(tp.rating_avg, tp.rating_count)} • ${nJobs(tp.jobs_count)}</div>
                  ${noGuarantee(r) ? "" : guaranteeChip()}</div>
                <div style="text-align:end"><div class="muted xsmall">${t(r.status === "done" ? "you_paid" : "you_pay")}</div><div class="price-lg">${money(cash)}</div>
                  ${partsDue(r) ? `<div class="muted xsmall">${t("incl_parts", { n: money(partsDue(r)) })}</div>` : ""}
                  ${Number(r.credit_used) > 0 ? `<div class="muted xsmall">${t("after_credit")}</div>` : ""}</div>
              </div>
              ${trackStepper(r.status, r.quote_only, r.service)}
              ${CHAT_OPEN.includes(r.status) ? `${!tPhone ? `<div class="lock-note">${ic("shield", "xs")} ${t("phone_locked")}</div>` : ""}<div class="row">
                ${callBtn(tPhone, t("call_tech"))}
                <a class="btn light small grow chat-btn" href="#/chat/${r.id}">${ic("chat", "sm")} ${t("chat")} <span class="dot-n hidden" id="chatN"></span></a>
              </div>` : ""}
            </div>`;
          if (r.quote_only && r.status !== "done") body += quoteCard("customer", r.final_price);
          body += inspectionClosedHtml(r, "customer") + qtyCard(r, "customer") + agreeCard(r, "customer");
          if (r.status === "review" || r.status === "working") {
            const items = checklist(jt);
            body += `<div class="card review-card ${r.status === "review" ? "hot" : ""}">
              <div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><h3>${t("inspect_title")}</h3><div class="muted small">${t("inspect_sub")}</div></div></div>
              ${checklistBlock(jt, r.status === "review")}
              ${r.status === "review" && r.review_hold ? `<div class="parts-done wait">${ic("flag", "sm")}<div class="grow"><b>${t("hold_cust_t")}</b><div class="xsmall">${t("hold_cust_sub")}</div></div></div>`
                : r.status === "review" ? `<div class="review-cd" data-deadline="${new Date(r.review_at).getTime() + reviewSec(r) * 1000}" data-total="${reviewSec(r) * 1000}">
                  <div class="cd-track"></div><div class="cd-bar"></div><span class="muted xsmall">${ic("clock", "xs")} ${t("auto_approve_in")} <span class="cd-time hrs"></span></span></div>` : ""}
              ${r.status === "review" ? `
                <button class="btn ok" id="confirm" ${items.length ? "disabled" : ""}>${ic("check", "sm")} ${t("confirm_receipt")}</button>
                <button class="btn link" id="issue">${ic("flag", "sm")} ${t("has_issue")}</button>` : ""}
            </div>`;
          }
          if (r.status === "done") {
            const { data: rt } = await sb.from("ratings").select("*").eq("request_id", id).maybeSingle();
            const valid = gEnd && gEnd > new Date();
            body += `<div class="card g-card ${noGuarantee(r) ? "hidden" : ""} ${valid ? "" : "ended"}">
              <div class="row"><div class="g-badge sm">${ic("shieldok")}</div><div class="grow"><b>${t("guarantee")}</b><div class="muted small">${valid ? t("guarantee_until", { d: fmtDate(gEnd) }) : t("guarantee_ended")}</div></div>
              ${valid ? `<button class="btn small light" id="claim" style="width:auto;margin:0">${t("claim_guarantee")}</button>` : ""}</div>
              <div id="wclaim"></div>
            </div>
            <a class="btn" href="#/new/${r.service}/tech/${r.technician_id}">${ic("refresh", "sm")} ${t("rebook")}</a>
            <a class="btn light" href="#/receipt/${r.id}" style="margin-bottom:12px">${ic("receipt", "sm")} ${t("view_receipt")}</a>`;
            body += rt
              ? `<div class="card center"><div class="stars" style="font-size:24px">${"★".repeat(rt.stars)}</div><div class="muted">${esc(rt.comment)}</div></div>`
              : `<div class="card center"><h3>${t(r.quote_only ? "q_how_was" : "how_was")}</h3>
                  <div class="big-stars" id="st">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}">${ic("star")}</button>`).join("")}</div>
                  <textarea id="cm" placeholder="${t("rate_ph")}"></textarea>
                  <button class="btn" id="rate">${t("send_rating")}</button></div>`;
          }
          if (r.status !== "done") body += materialsCard(r, "customer") + (r.parts_mode === "self" && !noGuarantee(r) ? suppliersBlock(r.service, [r.lat, r.lng]) : "");
          else if (matList(r).length) body += materialsCard(r, "customer");
          body += `<div class="card flat row">${ic("pin", "sm")}<div class="grow small muted">${esc(r.address)}</div></div>
            ${["assigned", "on_the_way", "arrived"].includes(r.status) ? `<button class="btn link danger-link" id="cancelJob">${ic("close", "sm")} ${t("cancel_req")}</button>` : ""}
            <button class="btn link" id="report">${ic("alert", "sm")} ${t("problem")}</button>`;
          render(body);
          if (live) disposeTrack = mountTracking(r, tp);
          if (CHAT_OPEN.includes(r.status)) chatBadge(r.id);
          bindMaterials(r); bindQty(r); bindAgree(r);
        } else {
          render(head + `<div class="card empty">${ic("close")}<div>${t("cancelled_msg")}</div><a class="btn" href="#/new/${r.service}">${t("order_again")}</a></div>`);
        }
        bind(r);
      } finally { busy = false; }
    };

    const bind = (r) => {
      $$(".accept").forEach((b) => (b.onclick = () => run(b, async () => {
        if (!(await confirmBox(t("accept_q", { n: b.dataset.n }), t(r.quote_only ? "q_accept_sub" : "accept_sub", { p: money(b.dataset.p) }), t("accept_ok")))) return;
        const { error } = await sb.rpc("accept_offer", { p_offer: b.dataset.id });
        if (error) throw error;
        toast(t("accepted_toast"));
        await loadProfile(); setNav();
        await draw();
      })));
      $$(".decline").forEach((b) => (b.onclick = () => run(b, async () => {
        b.closest(".offer").classList.add("out");
        const { error } = await sb.rpc("decline_offer", { p_offer: b.dataset.id });
        if (error) throw error;
        setTimeout(() => draw().catch(console.error), 250);
      })));
      const bump = async (n) => {
        const { error } = await sb.from("requests").update({
          offered_price: Number(r.offered_price) + n, search_started_at: new Date().toISOString(),
        }).eq("id", r.id);
        if (error) throw error;
        if (n) toast(t("raised"));
        await draw();
      };
      $$(".raise").forEach((b) => (b.onclick = () => run(b, async () => {
        const { error } = await sb.from("requests").update({ offered_price: Number(r.offered_price) + Number(b.dataset.n) }).eq("id", r.id);
        if (error) throw error;
        toast(t("raised"));
        await draw();
      })));
      $$(".again").forEach((b) => (b.onclick = () => run(b, () => bump(Number(b.dataset.n)))));
      if ($("#notifyFree")) $("#notifyFree").onclick = (e) => run(e.currentTarget, async () => {
        const { error } = await sb.rpc("notify_when_free", { p_request: r.id });
        if (error) throw error;
        if (pushSupported() && Notification.permission === "default") await enablePush(false).catch(() => {});
        toast(t("notify_on")); await draw();
      });
      if ($("#cancel")) $("#cancel").onclick = (e) => run(e.currentTarget, async () => {
        if (!(await confirmBox(t("cancel_q"), t("cancel_sub"), t("cancel_req"), true))) return;
        const { error } = await sb.from("requests").update({ status: "cancelled" }).eq("id", r.id);
        if (error) throw error;
        toast(t("cancelled_ok"));
        await draw();
      });
      // inspection checklist
      const cks = $$(".ck");
      const syncCk = () => { if ($("#confirm")) $("#confirm").disabled = cks.some((c) => !c.checked); };
      cks.forEach((c) => (c.onchange = () => { c.closest(".chk").classList.toggle("on", c.checked); syncCk(); }));
      if ($("#confirm")) $("#confirm").onclick = (e) => run(e.currentTarget, async () => {
        if (cks.some((c) => !c.checked)) throw new Error(t("check_all"));
        if (!(await confirmBox(t("confirm_q"), t("confirm_sub"), t("confirm_receipt")))) return;
        const { error } = await sb.rpc("confirm_job", { p_request: r.id });
        if (error) throw error;
        toast(t("received_ok"));
        await draw();
      });
      const report = async (kind, q) => {
        const res = await askReport(q, kind === "warranty" ? t("claim_next") : t("issue_next"));
        if (!res) return;
        const photos = [];
        for (let i = 0; i < res.files.length; i++) photos.push(publicUrl(await upload("photos", res.files[i], "r" + i)));
        const { error } = await sb.from("reports").insert({ request_id: r.id, reporter_id: S.profile.id, body: res.text, kind, photos });
        if (error) throw error;
        toast(kind === "warranty" ? t("claim_sent") : t("problem_sent"));
        if (kind === "warranty") mountClaim($("#wclaim"), r.id, "customer");
      };
      if ($("#wclaim")) mountClaim($("#wclaim"), r.id, "customer");
      if ($("#issue")) $("#issue").onclick = (e) => run(e.currentTarget, () => report("inspection", t("problem_q")));
      if ($("#claim")) $("#claim").onclick = (e) => run(e.currentTarget, () => report("warranty", t("claim_q")));
      let chosen = 0;
      $$("#st button").forEach((b) => (b.onclick = () => {
        chosen = Number(b.dataset.n);
        $$("#st button").forEach((x) => x.classList.toggle("on", Number(x.dataset.n) <= chosen));
      }));
      if ($("#rate")) $("#rate").onclick = (e) => run(e.currentTarget, async () => {
        if (!chosen) throw new Error(t("rate_stars"));
        const { error } = await sb.rpc("rate_job", { p_request: r.id, p_stars: chosen, p_comment: $("#cm").value });
        if (error) throw error;
        toast(t("thanks_rating"));
        lastStatus = null; await draw();
      });
      if ($("#report")) $("#report").onclick = (e) => run(e.currentTarget, () => report("problem", t("problem_q")));
      if ($("#cancelJob")) $("#cancelJob").onclick = (e) => run(e.currentTarget, async () => {
        const fee = Math.min(Number(r.inspection_fee ?? S.settings.inspection_fee ?? 150), Number(r.final_price) || 150);
        if (!(await confirmBox(t("cancel_q"), r.status === "arrived" ? t(r.service === "cleaning" ? "cancel_onsite_sub_cl" : "cancel_onsite_sub", { f: money(fee) }) : t("cancel_job_sub"), t("cancel_req"), true))) return;
        const { error } = await sb.rpc("cancel_assigned", { p_request: r.id });
        if (error) throw error;
        toast(t("cancelled_ok")); await draw();
      });
    };

    await draw();
    startTicker(() => { lastStatus = null; draw().catch(console.error); });
    listen("offers", "offers", `request_id=eq.${id}`, () => draw().catch(console.error));
    listen("req", "requests", `id=eq.${id}`, () => { lastStatus = null; draw().catch(console.error); });
    listen("msgs", "messages", `request_id=eq.${id}`, () => chatBadge(id), "INSERT");
    every(30000, () => draw().catch(console.error));
  }


  // ======================= HOME FILE (customer) =======================
  // Every job done in the home, its guarantee, and the maintenance that comes next.
  function dueMaintenance(reqs) {
    const done = reqs.filter((r) => r.status === "done" && r.done_at);
    const out = [];
    done.forEach((r) => {
      const jt = jobType(r.job_type_id);
      if (!jt || !jt.remind_months) return;
      const later = reqs.find((z) => z.job_type_id === r.job_type_id && new Date(z.created_at) > new Date(r.done_at));
      if (later) return;
      const due = new Date(r.done_at); due.setMonth(due.getMonth() + jt.remind_months);
      out.push({ r, jt, due, total: jt.remind_months * 30 * 864e5 });
    });
    return out.sort((x, y) => x.due - y.due);
  }
  const maintCard = (m, techs) => {
    const tp = techs[m.r.technician_id] || {};
    const overdue = m.due <= new Date();
    return `<div class="card maint ${overdue ? "due" : ""}" data-deadline="${m.due.getTime()}" data-total="${m.total}">
      <div class="row">${svcIcon(m.r.service, "li-ic")}<div class="grow"><b>${esc(jtName(m.jt))}</b>
        <div class="muted small">${overdue ? t("maint_due_now") : t("maint_due_on", { d: fmtDate(m.due) })}</div></div>
        ${overdue ? `<span class="badge amber">${t("maint_due")}</span>` : `<span class="badge">${tc("maint_in", "days", Math.max(1, Math.ceil((m.due - new Date()) / 864e5)))}</span>`}</div>
      <a class="btn small ${overdue ? "" : "light"}" style="width:100%;margin-top:12px" href="#/new/${m.r.service}${m.r.technician_id ? "/tech/" + m.r.technician_id : ""}">${ic("refresh", "xs")} ${tp.full_name ? t("maint_book_with", { n: firstName(tp.full_name) }) : t("maint_book")}</a>
      <div class="cd-track"></div><div class="cd-bar"></div>
    </div>`;
  };

  async function viewHomeFile() {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const { data, error } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const reqs = data || [];
    const done = reqs.filter((r) => r.status === "done").sort((x, y) => new Date(y.done_at || y.created_at) - new Date(x.done_at || x.created_at));
    const techs = await profilesMap(done.map((r) => r.technician_id));
    const spent = done.reduce((s, r) => s + Number(r.final_price || 0), 0);
    const saved = done.reduce((s, r) => s + Math.max(0, Number(r.market_price || 0) - Number(r.final_price || 0)), 0);
    const now = new Date();
    const activeG = done.filter((r) => guaranteeEnd(r) && guaranteeEnd(r) > now);
    const maint = dueMaintenance(reqs);
    const addrs = [...new Set(done.map((r) => (r.address || "").split("،")[0].trim()).filter(Boolean))];
    let filter = "";
    const timeline = () => {
      const list = done.filter((r) => !filter || (r.address || "").startsWith(filter));
      let lastKey = "";
      return list.map((r) => {
        const d = new Date(r.done_at || r.created_at);
        const key = d.toLocaleDateString(LANG === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric" });
        const head = key !== lastKey ? `<div class="tl-month">${key}</div>` : "";
        lastKey = key;
        const tp = techs[r.technician_id] || {};
        const g = guaranteeEnd(r);
        const gOn = g && g > now;
        return `${head}<div class="tl-item">
          <div class="tl-dot svc-${r.service}">${ic(SERVICES[r.service] || "tools")}</div>
          <div class="card tl-card">
            <div class="row between"><b>${esc(jobName(r))}</b><b>${money(r.final_price)}</b></div>
            <div class="muted small">${fmtDate(d)}${qtyText(r) ? " • " + qtyText(r) : ""}${tp.full_name ? " • " + esc(tp.full_name) : ""}</div>
            <div style="margin-top:6px">${noGuarantee(r) ? "" : gOn ? `<span class="g-chip">${ic("shieldok", "xs")} ${t("guarantee_until", { d: fmtDate(g) })}</span>` : `<span class="badge">${t("guarantee_ended")}</span>`}</div>
            <div class="tl-actions">
              <a class="chip-btn" href="#/receipt/${r.id}">${ic("receipt", "xs")} ${t("view_receipt")}</a>
              ${gOn ? `<a class="chip-btn" href="#/req/${r.id}">${ic("shieldok", "xs")} ${t("claim_guarantee")}</a>` : ""}
              ${r.technician_id ? `<a class="chip-btn brand" href="#/new/${r.service}/tech/${r.technician_id}">${ic("refresh", "xs")} ${t("rebook_short")}</a>` : ""}
            </div>
          </div>
        </div>`;
      }).join("");
    };
    const paint = () => {
      cleanup();
      render(`
        <div class="house-hero">
          <div class="row between"><div><div class="small" style="color:#AEB7C6">${t("house_t")}</div><h1 style="color:#fff;margin:2px 0 0">${t("house_sub")}</h1></div><div class="house-ic">${ic("house")}</div></div>
          <div class="house-stats">
            <div><b>${num(done.length)}</b><span>${t("house_jobs")}</span></div>
            <div><b>${money(spent)}</b><span>${t("house_spent")}</span></div>
            <div><b class="mint">${money(saved)}</b><span>${t("house_saved")}</span></div>
            <div><b>${num(activeG.length)}</b><span>${t("house_guar")}</span></div>
          </div>
        </div>
        ${maint.length ? `<h2>${t("maint_t")}</h2><div class="muted small" style="margin:-6px 0 10px">${t("maint_sub")}</div>${maint.slice(0, 4).map((m) => maintCard(m, techs)).join("")}` : ""}
        <h2>${t("house_history")}</h2>
        ${addrs.length > 1 ? `<div class="addr-chips"><button class="chip addr ${!filter ? "on" : ""}" data-a="">${t("all")}</button>${addrs.map((x) => `<button class="chip addr ${filter === x ? "on" : ""}" data-a="${esc(x)}">${ic("house", "xs")} ${esc(x)}</button>`).join("")}</div>` : ""}
        ${done.length ? `<div class="timeline">${timeline()}</div>` : `<div class="empty">${ic("house")}<div>${t("house_empty")}</div><a class="btn" href="#/">${t("order_tech")}</a></div>`}
        <div class="card flat row" style="margin-top:8px">${ic("shieldok")}<div class="muted small">${t("house_note")}</div></div>`);
      $$(".addr-chips .chip").forEach((b) => (b.onclick = () => { filter = b.dataset.a; paint(); }));
      startTicker();
    };
    paint();
  }

  // ======================= TECHNICIAN PUBLIC PROFILE =======================
  async function viewTechProfile(techId) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const [pm, { data: rts }] = await Promise.all([
      profilesMap([techId]),
      sb.from("ratings").select("stars,comment,created_at").eq("technician_id", techId).order("created_at", { ascending: false }).limit(30),
    ]);
    const tp = pm[techId];
    if (!tp) { render(`<div class="empty">${ic("user")}<div>${t("error_title")}</div></div>`); return; }
    const dist = [5, 4, 3, 2, 1].map((s) => [s, (rts || []).filter((r) => r.stars === s).length]);
    const total = (rts || []).length || 1;
    render(`
      <div class="row" style="margin-bottom:8px">${backLink()}<span class="grow"></span></div>
      <div class="tp-hero">
        ${avatar(tp, "xxl")}
        <h1>${esc(tp.full_name)}</h1>
        <div>${verifiedTag(tp)} ${(tp.services || []).includes("cleaning") ? "" : guaranteeChip()}</div>
        ${tp.area ? `<div class="muted small">${ic("pin", "xs")} ${esc(tp.area)}</div>` : ""}
      </div>
      <div class="kpis three">
        <div class="card"><div class="num">★ ${num(Number(tp.rating_avg || 0).toFixed(1))}</div><div class="muted small">${t("rating")}</div></div>
        <div class="card"><div class="num">${num(tp.jobs_count || 0)}</div><div class="muted small">${t("jobs_done_lbl")}</div></div>
        <div class="card"><div class="num">${num(tp.years_exp || 0)}</div><div class="muted small">${t("years")}</div></div>
      </div>
      ${tp.bio ? `<div class="card"><p style="margin:0">${esc(tp.bio)}</p></div>` : ""}
      <div class="card"><div class="muted small" style="margin-bottom:8px">${t("services_lbl")}</div>
        <div class="chips">${(tp.services || []).map((k) => `<span class="chip on">${ic(SERVICES[k] || "tools", "xs")} ${svcName(k)}</span>`).join("")}</div>
        <div class="muted xsmall" style="margin-top:10px">${t("member_since", { d: fmtDate(tp.created_at) })}</div>
      </div>
      ${(tp.work_photos || []).length ? `<h2>${t("work_t")}</h2><div class="photos">${tp.work_photos.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${t("work_t")}"/></a>`).join("")}</div>` : ""}
      <h2>${t("reviews")}</h2>
      ${(rts || []).length ? `<div class="card">
          ${dist.map(([s, n]) => `<div class="dist"><span>${num(s)} ★</span><div class="dist-bar"><i style="width:${(n / total) * 100}%"></i></div><span class="muted small">${num(n)}</span></div>`).join("")}
        </div>
        ${rts.filter((r) => r.comment).map((r) => `<div class="card review"><div class="row between"><span class="stars">${"★".repeat(r.stars)}<span class="muted">${"★".repeat(5 - r.stars)}</span></span><span class="muted xsmall">${timeAgo(r.created_at)}</span></div><div>${esc(r.comment)}</div></div>`).join("")}`
        : `<div class="card flat muted small">${t("no_reviews")}</div>`}
      ${S.profile.role === "customer" && (tp.services || []).length ? `<div class="card book-card"><h3>${t("rebook")}</h3><div class="chips" style="margin-top:8px">${tp.services.map((k) => `<a class="btn small" href="#/new/${k}/tech/${tp.id}" style="width:auto;margin:0">${ic(SERVICES[k], "xs")} ${svcName(k)}</a>`).join("")}</div></div>` : ""}`);
  }

  // ======================= RECEIPT =======================
  async function viewReceipt(id) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
    if (error) throw error;
    const pm = await profilesMap([r.customer_id, r.technician_id]);
    const tp = pm[r.technician_id] || {}, cp = pm[r.customer_id] || (r.customer_id === S.profile.id ? S.profile : {});
    const no = r.id.split("-")[0].toUpperCase();
    const saved = Math.max(0, Number(r.market_price || 0) - Number(r.final_price || 0));
    const cash = Number(r.final_price || 0) - Number(r.credit_used || 0) + partsDue(r);
    const gEnd = guaranteeEnd(r);
    const line = (k, v, cls = "") => `<div class="rc-line ${cls}"><span>${k}</span><b>${v}</b></div>`;
    render(`
      <div class="row no-print" style="margin-bottom:12px">${backBtn(S.profile.role === "customer" ? "#/req/" + id : "#/job/" + id)}<h1 class="grow" style="margin:0">${t("receipt_t")}</h1></div>
      <div class="receipt" id="rc">
        <div class="rc-head">
          <div class="rc-brand"><span class="logo-mark"></span><span class="wordmark">inwork</span></div>
          <div class="rc-ok">${ic("check")}</div>
          <div class="rc-total">${money(cash)}</div>
          <div class="rc-paid">${t("you_paid")}</div>
          <div class="muted small">${esc(jobName(r))}${qtyText(r) ? " • " + qtyText(r) : ""}</div>
        </div>
        <div class="rc-cut"></div>
        <div class="rc-body">
          ${line(t("receipt_no"), `<span dir="ltr">#${no}</span>`)}
          ${line(t("date"), fmtDate(r.done_at || r.created_at))}
          ${line(t("technician"), `${esc(tp.full_name || "")} ${verifiedTag(tp)}`)}
          ${line(t("the_customer"), esc(cp.full_name || ""))}
          ${line(svcName(r.service), esc(jobName(r)))}
          ${qtyText(r) ? line(t("qty"), qtyText(r)) : ""}
          <div class="rc-sep"></div>
          ${r.market_price ? line(t("market_ref"), `<span class="strike">${money(r.market_price)}</span>`) : ""}
          ${line(t(r.quote_only ? "q_fee" : "labour"), money(r.final_price))}
          ${saved ? line(t("you_saved"), money(saved), "ok") : ""}
          ${partsDue(r) ? line(t("parts_line"), money(partsDue(r))) : ""}
          ${Number(r.credit_used) > 0 ? line(t("credit_used"), "− " + money(r.credit_used), "ok") : ""}
          <div class="rc-sep"></div>
          ${line(t("pay_cash"), money(cash), "big")}
          ${gEnd ? `<div class="rc-g">${ic("shieldok", "sm")} ${t("guarantee_until", { d: fmtDate(gEnd) })}</div>` : ""}
          ${r.parts_mode === "self" ? `<div class="muted xsmall" style="margin-top:10px">${t("receipt_note_self")}</div>` : r.parts_mode === "tech" ? `<div class="muted xsmall" style="margin-top:10px">${t("receipt_note_tech")}</div>` : ""}
        </div>
      </div>
      <div class="row no-print" style="gap:10px;margin-top:14px">
        <button class="btn light grow" id="pr">${ic("doc", "sm")} ${t("print")}</button>
        <button class="btn grow" id="sh">${ic("share", "sm")} ${t("share")}</button>
      </div>`);
    $("#pr").onclick = () => window.print();
    $("#sh").onclick = async () => {
      const txt = `inwork — ${t("receipt_t")} #${no}\n${jobName(r)}${qtyText(r) ? " (" + qtyText(r) + ")" : ""}\n${t("technician")}: ${tp.full_name || ""}\n${t(r.quote_only ? "q_fee" : "labour")}: ${money(r.final_price)}\n${saved ? t("you_saved") + ": " + money(saved) + "\n" : ""}${t("pay_cash")}: ${money(cash)}\n${gEnd ? t("guarantee_until", { d: fmtDate(gEnd) }) : ""}`;
      if (navigator.share) { try { await navigator.share({ title: t("receipt_t"), text: txt }); } catch (e) { /* cancelled */ } }
      else { try { await navigator.clipboard.writeText(txt); toast(t("copied")); } catch (e) { /* ignore */ } }
    };
  }

  // ======================= CHAT =======================
  function reportUser(id) {
    const keys = ["rr_abuse", "rr_harass", "rr_fraud", "rr_content", "rr_other"];
    openModal(`<h3>${t("rep_user")}</h3><div class="muted small" style="margin:6px 0 12px">${t("rep_user_sub")}</div>
      ${keys.map((k) => `<label class="rep-opt"><input type="radio" name="why" value="${k}"/><span>${t(k)}</span></label>`).join("")}
      <textarea id="m-more" rows="2" maxlength="1000" placeholder="${t("rep_details")}"></textarea>
      <button class="btn" id="m-ok">${t("send")}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $("#m-ok", m).onclick = (e) => run(e.currentTarget, async () => {
        const c = $("input[name=why]:checked", m);
        if (!c) throw new Error(t("rep_pick"));
        const { error } = await sb.rpc("report_user", { p_request: id, p_reason: t(c.value), p_details: $("#m-more", m).value });
        if (error) throw error;
        closeModal(); toast(t("rep_sent"));
      });
    });
  }
  function changePassword() {
    openModal(`<h3>${t("cpw")}</h3><label>${t("cpw_old")}</label><input id="m-old" type="password" autocomplete="current-password"/>
      <label>${t("cpw_new")}</label><input id="m-new" type="password" autocomplete="new-password"/>
      <button class="btn" id="m-ok">${t("save")}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $("#m-ok", m).onclick = (e) => run(e.currentTarget, async () => {
        const pw = $("#m-new", m).value;
        if (pw.length < 6) throw new Error(t("e_pw"));
        const { error: bad } = await sb.auth.signInWithPassword({ email: S.session.user.email, password: $("#m-old", m).value });
        if (bad) throw /Invalid login/i.test(bad.message) ? new Error(t("cpw_bad")) : bad;
        const { error } = await sb.auth.updateUser({ password: pw });
        if (error) throw error;
        closeModal(); toast(t("cpw_done"));
      });
    });
  }
  async function blockedList() {
    const { data, error } = await sb.rpc("my_blocks");
    if (error) throw error;
    openModal(`<h3>${t("blk_list")}</h3>${(data || []).map((x) => `<div class="row between" style="padding:10px 0"><b>${esc(x.full_name)}</b><button class="btn light small" data-u="${x.id}" style="width:auto;margin:0">${t("unblk")}</button></div>`).join("") || `<div class="muted" style="margin-top:8px">${t("blk_none")}</div>`}
      <button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $$("[data-u]", m).forEach((b) => (b.onclick = () => run(b, async () => { const { error: ue } = await sb.rpc("unblock_user", { p_user: b.dataset.u }); if (ue) throw ue; await blockedList(); })));
    });
  }
  // admin: carries out a deletion request that came from the registered number
  function adminDelete() {
    openModal(`<h3>${t("adel")}</h3><div class="muted small" style="margin:6px 0 12px">${t("adel_sub")}</div><input id="m-ph" type="tel" inputmode="numeric" placeholder="01012345678" style="direction:ltr"/>
      <button class="btn red" id="m-ok">${t("adel_ok")}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $("#m-ok", m).onclick = (e) => run(e.currentTarget, async () => {
        const ph = normPhone($("#m-ph", m).value);
        if (!/^01\d{9}$/.test(ph)) throw new Error(t("e_phone"));
        if (!(await confirmBox(t("adel_ok"), ph, t("adel_ok"), true))) return;
        const { error } = await sb.rpc("admin_delete_account", { p_phone: ph });
        if (error) throw error;
        toast(t("adel_done"));
      });
    });
  }
  // admin: a temporary password, sent only to the registered number
  function resetPassword() {
    openModal(`<h3>${t("rst")}</h3><div class="muted small" style="margin:6px 0 12px">${t("rst_sub")}</div><input id="m-ph" type="tel" inputmode="numeric" placeholder="01012345678" style="direction:ltr"/>
      <button class="btn" id="m-ok">${t("rst_go")}</button><button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $("#m-ok", m).onclick = (e) => run(e.currentTarget, async () => {
        const ph = normPhone($("#m-ph", m).value);
        if (!/^01\d{9}$/.test(ph)) throw new Error(t("e_phone"));
        const { data, error } = await sb.rpc("admin_reset_password", { p_phone: ph });
        if (error) throw error;
        openModal(`<h3>${esc(t("rst_ready", { n: data.name || "" }))}</h3><div class="muted small" style="margin-top:6px">${t("rst_once")}</div><div class="tmp-pw">${esc(data.password)}</div>
          <a class="btn ok" target="_blank" rel="noopener" href="https://wa.me/2${ph}?text=${encodeURIComponent(t("rst_msg", { n: data.name || "", w: data.password }))}">${t("rst_send")}</a>
          <button class="btn link" id="m-no">${t("cancel")}</button>`, (m2) => { $("#m-no", m2).onclick = closeModal; });
      });
    });
  }
  async function viewChat(id) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
    if (error) throw error;
    const otherId = r.customer_id === S.profile.id ? r.technician_id : r.customer_id;
    const [opm, oPhone] = await Promise.all([profilesMap([otherId]), getContact(id, r.status)]);
    const other = opm[otherId] || {};
    const [{ data: anyBlk }, { data: mineL }] = otherId ? await Promise.all([sb.rpc("blocked_with", { p_other: otherId }), sb.rpc("my_blocks")]) : [{}, {}];
    const mineBlk = (mineL || []).some((x) => x.id === otherId);
    const open = CHAT_OPEN.includes(r.status) && !anyBlk;
    const backTo = S.profile.role === "customer" ? "#/req/" + id : "#/job/" + id;
    render(`
      <div class="chat">
        <div class="chat-head">${backBtn(backTo)}${avatar(other)}<div class="grow"><b>${esc(other.full_name || "")}</b> ${verifiedTag(other)}<div class="muted xsmall">${esc(jobName(r))}</div></div>
          ${oPhone ? `<a class="icon-btn" href="tel:${esc(oPhone)}">${ic("phone", "sm")}</a>` : ""}${otherId ? `<button class="icon-btn" id="cmenu" aria-label="${t("chat_menu")}">${ic("dots", "sm")}</button>` : ""}</div>
        <div class="chat-guard">${ic("shieldok", "xs")} ${t("chat_guard")}</div>
        <div class="chat-body" id="cb"><div class="loading"><div class="spinner"></div></div></div>
        ${open ? `<form class="chat-input" id="cf"><label class="cam-btn" for="cph" aria-label="${t("send_photo")}">${ic("camera", "sm")}</label><input id="cph" type="file" accept="image/*" class="hidden"/><input id="ci" autocomplete="off" placeholder="${t("type_msg")}" maxlength="1000"/><button class="send-btn" type="submit">${ic("send", "rtl-flip")}</button></form>`
          : `<div class="chat-closed muted small">${t(anyBlk ? "blk_closed" : "chat_closed")}</div>`}
      </div>`, true);
    if ($("#cmenu")) $("#cmenu").onclick = () => openModal(`<h3>${esc(other.full_name || "")}</h3>
      <button class="btn light" id="m-rep">${ic("flag", "sm")} ${t("rep_user")}</button>
      <button class="btn ${mineBlk ? "light" : "red"}" id="m-blk">${t(mineBlk ? "unblk" : "blk")}</button>
      <button class="btn link" id="m-no">${t("cancel")}</button>`, (m) => {
      $("#m-no", m).onclick = closeModal;
      $("#m-rep", m).onclick = () => reportUser(id);
      $("#m-blk", m).onclick = () => { closeModal(); run(null, async () => {
        if (!mineBlk && !(await confirmBox(t("blk_q", { n: other.full_name || "" }), t("blk_sub"), t("blk_ok"), true))) return;
        const { error: be } = mineBlk ? await sb.rpc("unblock_user", { p_user: otherId }) : await sb.rpc("block_user", { p_request: id });
        if (be) throw be;
        toast(t(mineBlk ? "unblk_done" : "blk_done")); router();
      }); };
    });
    const msgs = [];
    const bubble = (m) => `<div class="msg ${m.sender_id === S.profile.id ? "me" : ""}"><div class="b">${m.photo ? `<a href="${esc(m.photo)}" target="_blank" rel="noopener"><img class="msg-img" src="${esc(m.photo)}" alt=""/></a>` : ""}${m.photo && m.body === t("photo_msg") ? "" : esc(m.body)}</div><span class="tm">${fmtTime(m.created_at)}</span></div>`;
    const paint = () => {
      const cb = $("#cb"); if (!cb) return;
      cb.innerHTML = msgs.length ? msgs.map(bubble).join("") : `<div class="chat-empty">${ic("chat", "lg")}<div class="muted small">${t("no_msgs")}</div></div>`;
      cb.scrollTop = cb.scrollHeight;
      localStorage.setItem("chatSeen-" + id, new Date().toISOString());
    };
    const { data } = await sb.from("messages").select("*").eq("request_id", id).order("created_at").limit(300);
    (data || []).forEach((m) => msgs.push(m));
    paint();
    listen("chat", "messages", `request_id=eq.${id}`, (x) => {
      if (x.new && !msgs.find((m) => m.id === x.new.id)) { msgs.push(x.new); paint(); if (x.new.sender_id !== S.profile.id) beep(); }
    }, "INSERT");
    if (open) $("#cph").onchange = () => {
      const f = $("#cph").files[0]; if (!f) return;
      run(null, async () => {
        toast(t("sending"));
        const url = publicUrl(await upload("photos", f, "chat", 1280));
        const { data: m, error: e3 } = await sb.from("messages").insert({ request_id: id, sender_id: S.profile.id, body: t("photo_msg"), photo: url }).select().single();
        if (e3) throw e3;
        $("#cph").value = "";
        if (!msgs.find((x) => x.id === m.id)) { msgs.push(m); paint(); }
      });
    };
    if (open) $("#cf").onsubmit = (e) => {
      e.preventDefault();
      const body = $("#ci").value.trim();
      if (!body) return;
      run(null, async () => {
        if (hasPhone(body) && !(await confirmBox(t("no_numbers_t"), t("no_numbers_sub"), t("send_anyway")))) return;
        $("#ci").value = "";
        const { data: m, error: e2 } = await sb.from("messages").insert({ request_id: id, sender_id: S.profile.id, body }).select().single();
        if (e2) throw e2;
        if (!msgs.find((x) => x.id === m.id)) { msgs.push(m); paint(); }
      });
    };
  }

  // ======================= TECHNICIAN =======================
  function viewTechOnboarding() {
    const p = S.profile;
    const chosen = new Set(p.services || []);
    render(`
      <h1>${t("tech_onb")}</h1>
      <div class="muted" style="margin-bottom:12px">${t("tech_onb_sub")}</div>
      <div class="card">
        <label style="margin-top:0">${t("your_trade")}</label><div class="muted xsmall" style="margin:-4px 0 6px">${t("one_trade_note")}</div>
        ${GROUPS.map(([g, list]) => `<div class="grp-h">${t(g)}</div><div class="tiles" id="svcs-${g}">${list.map((k) => `<div class="tile pick ${chosen.has(k) ? "on" : ""}" data-s="${k}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></div>`).join("")}</div>`).join("")}
        <button type="button" class="add-trade hidden" id="addInsul">${svcIcon("insulation", "tile-ic")}<b class="grow">${t("add_insul")}</b>${ic("plus", "sm")}</button>
        <label>${t("work_area")}</label><input id="area" placeholder="${t("area_ph")}" value="${esc(p.area)}" />
        <label>${t("years")}</label><input id="yrs" type="number" inputmode="numeric" min="0" max="60" value="${p.years_exp ?? ""}" />
        <div id="workBox" class="hidden">
          <label>${t("work_t")}</label>
          <div class="muted small" style="margin-bottom:8px">${t("work_sub", { n: num(3) })}</div>
          <div class="photos" id="workPrev"></div>
          <input id="workf" type="file" accept="image/*" multiple class="hidden" />
          <div class="muted small" id="workN" style="margin-top:6px"></div>
          <label>${t("work_bio")}</label><textarea id="workBio" rows="2" maxlength="300" placeholder="${t("work_bio_ph")}">${esc(p.bio || "")}</textarea>
        </div>
        <label>${t("id_photos")}</label>
        ${photoTile("idf", t("id_front"))}
        ${photoTile("idb", t("id_back"))}
        <div class="card flat row" style="margin-top:12px">${ic("shield")}<div class="muted small">${t("id_note")}</div></div>
        <button class="btn" id="go">${t("submit_review")}</button>
      </div>`);
    // one trade each, except that a plumber may also take insulation and leaks; every trade but cleaning shows earlier work
    const PAIR = ["plumbing", "insulation"], MAX_WORK = 8;
    let works = [];
    const needWork = () => chosen.size > 0 && !chosen.has("cleaning");
    const paintTrades = () => {
      $$(".tile.pick").forEach((x) => x.classList.toggle("on", chosen.has(x.dataset.s)));
      $("#addInsul").classList.toggle("hidden", !(chosen.size === 1 && chosen.has("plumbing")));
      $("#workBox").classList.toggle("hidden", !needWork());
    };
    const toggle = (k) => {
      if (chosen.has(k)) chosen.delete(k);
      else { if (!(chosen.size && [...chosen, k].every((x) => PAIR.includes(x)))) chosen.clear(); chosen.add(k); }
      paintTrades();
    };
    $$(".tile.pick").forEach((b) => (b.onclick = () => toggle(b.dataset.s)));
    $("#addInsul").onclick = () => toggle("insulation");
    const paintWorks = () => {
      $("#workPrev").innerHTML = works.map((w, i) => `<div class="work-ph"><img src="${w.url}" alt=""/><button type="button" data-i="${i}" aria-label="${t("cancel")}">${ic("close", "xs")}</button></div>`).join("")
        + (works.length < MAX_WORK ? `<label class="photo-add" for="workf" style="margin:0">${ic("camera")}<span class="xsmall">${t("work_add")}</span></label>` : "");
      $("#workN").textContent = t("work_count", { a: num(works.length), b: num(3) });
      $("#workN").classList.toggle("ok-txt", works.length >= 3);
      $$("#workPrev button").forEach((b) => (b.onclick = () => { works.splice(Number(b.dataset.i), 1); paintWorks(); }));
    };
    $("#workf").onchange = () => { works = works.concat([...$("#workf").files].map((f) => ({ f, url: URL.createObjectURL(f) }))).slice(0, MAX_WORK); $("#workf").value = ""; paintWorks(); };
    paintTrades(); paintWorks();
    bindPhotoTile("idf"); bindPhotoTile("idb");
    $("#go").onclick = (e) => run(e.currentTarget, async () => {
      if (!chosen.size) throw new Error(t("e_trade"));
      if (!$("#area").value.trim()) throw new Error(t("e_area"));
      if (needWork() && works.length < 3) throw new Error(t("e_work", { n: num(3) }));
      if (!$("#idf").files[0] || !$("#idb").files[0]) throw new Error(t("e_ids"));
      const f = await upload("private", $("#idf").files[0], "id_front");
      const b = await upload("private", $("#idb").files[0], "id_back");
      const work_photos = [];
      if (needWork()) for (let i = 0; i < works.length; i++) work_photos.push(publicUrl(await upload("photos", works[i].f, "work" + i)));
      const upd = { services: [...chosen], work_photos, bio: needWork() ? $("#workBio").value.trim() : "", area: $("#area").value.trim(), id_front_path: f, id_back_path: b };
      if ($("#yrs").value !== "") upd.years_exp = Math.max(0, Math.min(60, Number($("#yrs").value)));
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(S.profile, upd);
      router();
    });
  }

  // a photo picker that looks like the rest of the app and shows the chosen picture
  const photoTile = (id, label) => `<label class="up-tile" for="${id}"><span class="up-prev" id="${id}-prev">${ic("camera")}</span>
      <span class="grow"><b>${label}</b><span class="muted xsmall up-state" id="${id}-st">${t("up_pick")}</span></span>${ic("chev", "sm rtl-flip")}</label>
    <input id="${id}" type="file" accept="image/*" class="hidden" />`;
  const bindPhotoTile = (id) => { const inp = $("#" + id); if (!inp) return; inp.onchange = () => { const f = inp.files[0];
    $("#" + id + "-prev").innerHTML = f ? `<img src="${URL.createObjectURL(f)}" alt=""/>` : ic("camera");
    $("#" + id + "-st").textContent = f ? t("up_done") : t("up_pick"); inp.closest && $("#" + id + "-prev").parentElement.classList.toggle("done", !!f); }; };
  const resetPhotoTile = (id) => { const inp = $("#" + id); if (!inp) return; inp.value = ""; $("#" + id + "-prev").innerHTML = ic("camera"); $("#" + id + "-st").textContent = t("up_pick"); $("#" + id + "-prev").parentElement.classList.remove("done"); };
  function viewTechPending() {
    const p = S.profile;
    const blocked = p.status === "blocked";
    render(`
      <div class="card center" style="margin-top:20px">
        ${blocked ? ic("alert", "lg") : `<div class="radar"><span></span><span></span><span></span><div class="core">${ic("shield")}</div></div>`}
        <h3>${t(blocked ? "blocked" : "in_review")}</h3>
        <div class="muted">${t(blocked ? "blocked_sub" : "in_review_sub")}</div>
        ${blocked ? "" : `<div class="review-eta">${ic("clock", "sm")} ${t("review_eta")}</div>`}
      </div>
      <a class="btn wa-btn" target="_blank" rel="noopener" href="https://wa.me/${CFG.SUPPORT_WHATSAPP}?text=${encodeURIComponent(t(blocked ? "support_msg_blocked" : "support_msg_review", { n: p.full_name || "", p: p.phone || "" }))}">${ic("wa", "sm")} ${t("contact_support_wa")}</a>
      <button class="btn ghost" id="out">${ic("logout", "sm")} ${t("logout")}</button>`);
    $("#out").onclick = () => signOutHere();
    every(15000, async () => {
      const { data } = await sb.rpc("my_profile");
      if (data && data.status === "approved") { Object.assign(S.profile, data); toast(t("activated")); router(); }
    });
  }

  // Technician home: requests arrive one at a time as a card with a countdown (inDrive style)
  async function viewTechHome() {
    const p = S.profile;
    const online = localStorage.getItem("online") === "1";
    if (online) startSharing();
    const skipped = new Set(JSON.parse(sessionStorage.getItem("skipped") || "[]"));
    const saveSkipped = () => sessionStorage.setItem("skipped", JSON.stringify([...skipped]));
    let eta = 30, known = null, busy = false, lastMine = {}, sel = null;
    const repeatCache = new Map(), briefCache = new Map();
    const pctFor = (r) => (FREE() ? 0 : repeatCache.get(r.customer_id) ? Number(S.settings.repeat_commission_pct ?? S.settings.commission_pct) : Number(S.settings.commission_pct));
    const netOf = (r) => Math.round(Number(r.offered_price) * (1 - pctFor(r) / 100));

    // an active job always comes first
    const { data: act } = await sb.from("requests").select("*").eq("technician_id", p.id).in("status", ["assigned", "on_the_way", "arrived", "working", "review"]).order("created_at", { ascending: false }).limit(1);
    const activeJob = act && act[0];

    render(`
      ${activeJob ? `<a class="active-job" href="#/job/${activeJob.id}">${svcIcon(activeJob.service, "li-ic")}<div class="grow"><b>${esc(jobName(activeJob))}</b><div>${LIVE.includes(activeJob.status) ? `<span class="live-tag">${t("live")}</span> ` : ""}${badge(activeJob.status)}</div></div>${ic("chev", "rtl-flip")}</a>` : ""}
      <div class="card">
        <label class="switch" style="margin:0">
          <span class="toggle"><input type="checkbox" id="on" ${online ? "checked" : ""}/><i></i></span>
          <div class="grow"><b>${t(online ? "online" : "offline")}</b><div class="muted small">${online ? (p.city ? t("online_city", { c: esc(p.city) }) : t("online_city_any")) : t("offline_sub")}</div></div>
        </label>
      </div>
      ${!FREE() && balCovers(p.wallet_balance) < LOW_BAL_JOB ? `<a class="low-bal" href="#/wallet">${ic("wallet", "sm")}<div class="grow"><b>${t("low_bal_t")}</b><div class="xsmall">${t("low_bal_sub", { n: money(balCovers(p.wallet_balance)) })}</div></div>${ic("chev", "sm rtl-flip")}</a>` : ""}
      ${online && pushSupported() && !pushOn() ? `<button class="notif-nudge" id="nudge">${ic("bell", "sm")} ${t("notif_enable")} <span class="muted xsmall">${t("notif_sub")}</span></button>` : ""}
      <div id="stage"></div>`);
    if ($("#nudge")) $("#nudge").onclick = (e) => run(e.currentTarget, async () => { if (await enablePush(false)) $("#nudge").remove(); });
    $("#on").onchange = async (e) => {
      const v = e.target.checked;
      localStorage.setItem("online", v ? "1" : "0");
      if (v) {
        try { const [a, o] = await getPosition(); S.profile.lat = a; S.profile.lng = o; await sb.from("profiles").update({ lat: a, lng: o, online: true }).eq("id", p.id); }
        catch (err) { toast(errMsg(err), true); }
        startSharing();
      } else {
        if (!S.track.ch) stopSharing();
        await sb.from("profiles").update({ online: false }).eq("id", p.id);
      }
      router();
    };
    if (!online) {
      $("#stage").innerHTML = `<div class="empty" style="padding-top:40px">${ic("radar")}<div><b>${t("go_online")}</b></div></div>`;
      return;
    }

    const draw = async () => {
      if (busy) return; busy = true;
      try {
        const since = new Date(Date.now() - SEARCH_SEC * 1000).toISOString();
        const [{ data: reqs }, { data: mine }, { data: me }] = await Promise.all([
          (() => {
            const mine = p.services.length ? p.services : ["none"];
            const extra = (S.jobTypes || []).filter((j) => (j.also_trades || []).some((x) => mine.includes(x))).map((j) => j.id);
            let q = sb.from("requests").select("*").eq("status", "open").gte("search_started_at", since);
            q = extra.length ? q.or(`service.in.(${mine.join(",")}),job_type_id.in.(${extra.join(",")})`) : q.in("service", mine);
            return q.order("created_at", { ascending: true }).limit(50);
          })(),
          sb.from("offers").select("*").eq("technician_id", p.id).eq("status", "pending"),
          sb.from("profiles").select("wallet_balance,lat,lng,city").eq("id", p.id).single(),
        ]);
        if (me) { Object.assign(S.profile, me); setNav(); }
        const myLive = (mine || []).filter((o) => offerDeadline(o) > Date.now());
        (mine || []).filter((o) => offerDeadline(o) <= Date.now() - 15000).forEach((o) => sb.from("offers").update({ status: "expired" }).eq("id", o.id));
        Object.keys(lastMine).forEach((rid) => {
          if (!myLive.find((o) => o.request_id === rid)) { toast(t(offerDeadline(lastMine[rid]) <= Date.now() ? "offer_expired" : "customer_declined")); skipped.add(rid); saveSkipped(); }
        });
        lastMine = {}; myLive.forEach((o) => (lastMine[o.request_id] = o));

        const list = (reqs || []).map((r) => ({ ...r, km: distanceKm(S.profile.lat, S.profile.lng, r.lat, r.lng), mine: r.preferred_tech === p.id }))
          // a "book again" request is reserved for its technician for the first 2 minutes
          .filter((r) => r.mine || !r.preferred_tech || r.others_notified || minutesAgo(r.search_started_at || r.created_at) > 2)
          // a technician gets every request in his city (25 km around him when either side is outside the listed cities)
          .filter((r) => (r.mine || sameArea(r, S.profile)) && searchDeadline(r) > Date.now())
          .sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0));
        const ids = new Set(list.map((r) => r.id));
        if (known && [...ids].some((x) => !known.has(x))) { beep(); toast(t("new_request")); }
        known = ids;

        const stage = $("#stage");
        if (!stage) return;
        const waiting = myLive.find((o) => ids.has(o.request_id));
        if (waiting) {
          const r = list.find((x) => x.id === waiting.request_id);
          stage.innerHTML = `
            <div class="incoming">
              <div class="inc-head">${svcIcon(r.service, "li-ic")}<div class="grow"><b>${esc(jobName(r))}</b><div class="small" style="color:#AEB7C6">${r.km != null ? `${num(r.km.toFixed(1))} ${t("km")} • ` : ""}${whenText(r)}</div></div></div>
              <div class="inc-body waiting-card">
                ${ring(offerDeadline(waiting), OFFER_SEC * 1000, t("waiting_customer"))}
                <div class="muted">${t(r.quote_only ? "q_fee" : "your_offer")}</div>
                <div class="price-lg" style="font-size:34px">${money(waiting.price)}</div>
                <button class="btn link withdraw" data-id="${waiting.id}">${t("withdraw")}</button>
              </div>
            </div>`;
        } else {
          const queue = list.filter((r) => !skipped.has(r.id) && !myLive.find((o) => o.request_id === r.id));
          if (!queue.length) {
            stage.innerHTML = `<div class="card center" style="padding:26px 16px">
              <div class="radar"><span></span><span></span><span></span><div class="core">${ic("radar")}</div></div>
              <h3>${t("waiting_requests")}</h3><div class="muted small">${t("waiting_requests_sub")}</div></div>
              ${S.profile.lat == null ? `<div class="guide">${t("no_loc")}</div>` : ""}`;
          } else {
            // check repeat customers for the whole list so every net figure is right
            await Promise.all([...new Set(queue.map((x) => x.customer_id))].filter((c) => !repeatCache.has(c)).map(async (c) => {
              const { count: prev } = await sb.from("requests").select("id", { count: "exact", head: true }).eq("technician_id", p.id).eq("customer_id", c).eq("status", "done");
              repeatCache.set(c, (prev || 0) > 0);
            }));
            queue.sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || netOf(b) - netOf(a));
            if (sel && !queue.find((x) => x.id === sel)) sel = null;
            if (!sel && queue.length > 1) {
              S.maps.forEach((m) => m.remove()); S.maps = [];
              stage.innerHTML = `<div class="feed-h"><b>${tc("feed_n", "reqs", queue.length)}</b><span class="muted xsmall">${t("feed_sorted")}</span></div>
                <div class="feed">${queue.map((x) => { const mins = estMinutes(x), net = netOf(x), ph = perHour(net, mins); return `
                  <button class="feed-row ${x.mine ? "mine" : ""}" data-id="${x.id}">
                    ${svcIcon(x.service, "li-ic")}
                    <div class="grow"><b>${esc(jobName(x))}</b>
                      <div class="muted xsmall">${x.km != null ? `${num(x.km.toFixed(1))} ${t("km")} • ` : ""}${whenText(x)}${qtyDesc(x) ? " • " + qtyDesc(x) : ""}</div>
                      <div class="xsmall feed-meta">${mins ? `${ic("clock", "xs")} ${fmtDur(mins)}` : ""}${x.mine ? ` <span class="feed-tag">${t("rebook_tag")}</span>` : repeatCache.get(x.customer_id) ? ` <span class="feed-tag">${t("feed_repeat")}</span>` : ""}</div></div>
                    <div class="feed-net"><div class="xsmall muted">${t(x.quote_only ? "q_fee" : "your_net")}</div><b>${money(net)}</b>${ph && !x.quote_only ? `<div class="xsmall ok-txt">${t("per_hour", { p: money(ph) })}</div>` : ""}
                      <div class="xsmall muted" data-deadline="${searchDeadline(x)}" data-total="${SEARCH_SEC * 1000}"><span class="cd-time"></span></div></div>
                  </button>`; }).join("")}</div>`;
              $$(".feed-row").forEach((b) => (b.onclick = () => { sel = b.dataset.id; reload(); }));
              return;
            }
            const r = sel ? queue.find((x) => x.id === sel) : queue[0];
            if (!briefCache.has(r.id)) {
              const { data: cb } = await sb.rpc("customer_brief", { p_request: r.id });
              briefCache.set(r.id, (cb && cb[0]) || null);
            }
            const brief = briefCache.get(r.id);
            if (!repeatCache.has(r.customer_id)) {
              const { count: prev } = await sb.from("requests").select("id", { count: "exact", head: true }).eq("technician_id", p.id).eq("customer_id", r.customer_id).eq("status", "done");
              repeatCache.set(r.customer_id, (prev || 0) > 0);
            }
            const isRepeat = repeatCache.get(r.customer_id);
            const pctNow = FREE() ? 0 : isRepeat ? Number(S.settings.repeat_commission_pct ?? S.settings.commission_pct) : Number(S.settings.commission_pct);
            // technicians may ask a little above the market price; what people agree on teaches the app the real price
            const base = Number(r.app_price || r.market_price || 0); const max = base ? offerCap(base) : Number(r.offered_price) + 1000; const minOffer = Math.ceil(Number(r.app_price || r.offered_price) * Number(S.settings.min_offer_pct ?? 90) / 100);
            const stepN = Number(r.offered_price) >= 1000 ? 50 : 10;
            const quick = r.quote_only ? [] : [1, 2, 3].map((n) => Number(r.offered_price) + n * stepN).filter((v) => v <= max);
            const fee = (Number(r.offered_price) * pctNow) / 100;
            stage.innerHTML = `
              <div class="incoming ${r.mine ? "mine" : ""}">
                ${r.mine ? `<div class="mine-tag">${ic("star", "xs")} ${t("rebook_tag")}</div>` : ""}
                ${isRepeat && !FREE() ? `<div class="repeat-tag">${ic("refresh", "xs")} ${t("repeat_tag", { n: num(pctNow), m: num(S.settings.commission_pct) })}</div>` : ""}
                <div class="inc-head">
                  ${ring(searchDeadline(r), SEARCH_SEC * 1000, "", "sm")}
                  <div class="grow"><div class="small" style="color:#AEB7C6">${t("new_request")}</div><b style="font-size:18px">${esc(jobName(r))}</b>
                    <div class="small" style="color:#AEB7C6">${r.km != null ? `${ic("pin", "sm")} ${num(r.km.toFixed(1))} ${t("km")} • ` : ""}${whenText(r)}${qtyDesc(r) ? " • " + qtyDesc(r) : ""}</div></div>
                  ${svcIcon(r.service, "li-ic")}
                </div>
                <div class="inc-body">
                  ${queue.length > 1 ? `<button class="btn ghost small back-feed">${ic("back", "sm rtl-flip")} ${t("feed_back")}</button>` : ""}
                  ${brief ? `<div class="cust-brief ${brief.late_cancels >= 2 ? "warn" : ""}">${ic("user", "sm")}<div class="grow"><b>${brief.done_count ? tc("cust_done", "done", brief.done_count) : t("cust_new")}</b>
                    <div class="xsmall muted">${t("cust_since", { d: new Date(brief.member_since).toLocaleDateString(LANG === "ar" ? "ar-EG" : "en-GB", { month: "long", year: "numeric" }) })} • ${brief.late_cancels ? tc("cust_cancels", "cancels", brief.late_cancels) : t("cust_no_cancels")}</div></div></div>` : ""}
                  ${answersHtml(r)}
                  <div>${esc(r.description)}</div>
                  ${reqLines(r) || r.quote_only ? "" : incExcHtml(jobType(r.job_type_id))}
                  ${r.video_path ? `<button class="btn light small vid" data-p="${esc(r.video_path)}" style="margin-top:8px">${ic("play", "sm")} ${t("video_watch")}</button>` : ""}${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
                  <div class="mini-map" id="rmap"></div>
                  ${techEarn(r, Number(r.offered_price), pctNow)}
                  ${r.when_text === "now" ? `<label style="margin-top:4px">${t("eta")}</label>
                  <div class="seg" id="eta">${[15, 30, 45, 60].map((m) => `<button data-m="${m}" class="${m === eta ? "on" : ""}">${num(m)} ${minW(m)}</button>`).join("")}</div>` : `<div class="when-note">${ic("calendar", "sm")} ${t("when_note", { w: whenText(r) })}</div>`}
                  <button class="btn take" data-p="${r.offered_price}">${t(r.quote_only ? "q_accept" : "accept_for", { n: money(r.offered_price) })}</button>
                  ${quick.length ? `<div class="muted small center" style="margin-top:12px">${t("or_offer")}</div>
                    <div class="quick">${quick.map((v) => `<button class="q" data-p="${v}">${money(v)}<small>${t("net_short", { n: money(Math.round(v * (1 - pctNow / 100))) })}</small></button>`).join("")}</div>` : ""}
                  ${FREE() ? "" : `<div class="muted small center" style="margin-top:10px">${t("commission_note", { n: money(fee) })}</div>`}
                  <button class="btn ghost skip">${ic("skip", "sm ltr-flip")} ${t("skip")}</button>
                </div>
              </div>
`;
            S.maps.forEach((m) => m.remove()); S.maps = [];
            const mm = makeMap($("#rmap"), [r.lat, r.lng], 14, { dragging: false, scrollWheelZoom: false, touchZoom: false, doubleClickZoom: false, gmaps: () => gmRoute([r.lat, r.lng], S.lastLoc) });
            L.marker([r.lat, r.lng], { icon: pinIcon("home", "#0B1526") }).addTo(mm);
            if (S.profile.lat != null) {
              const me2 = [S.profile.lat, S.profile.lng];
              L.marker(me2, { icon: pinIcon("tools", "#0EA371") }).addTo(mm);
              mm.fitBounds(L.latLngBounds([me2, [r.lat, r.lng]]), { padding: [30, 30], maxZoom: 15 });
              fetchRoute(me2, [r.lat, r.lng]).then((rt) => { if (S.maps.includes(mm)) drawRoute(mm, rt.coords); });
            }
            $$("#eta button").forEach((b) => (b.onclick = () => { eta = Number(b.dataset.m); $$("#eta button").forEach((x) => x.classList.toggle("on", x === b)); }));
            const send = (price) => run(null, async () => {
              const fee2 = (price * pctNow) / 100;
              if (!FREE() && Number(S.profile.wallet_balance) < fee2) throw new Error(t("e_balance", { n: money(fee2) }));
              const { error } = await sb.from("offers").insert({ request_id: r.id, technician_id: p.id, price, eta_minutes: eta });
              if (error) throw error;
              toast(t("offer_sent"));
              await reload();
            });
            $(".take").onclick = () => send(Number(r.offered_price));
            $$(".q").forEach((b) => (b.onclick = () => send(Number(b.dataset.p))));
            $(".skip").onclick = () => { skipped.add(r.id); saveSkipped(); sel = null; reload(); };
            if ($(".back-feed")) $(".back-feed").onclick = () => { sel = null; reload(); };
          }
        }
        $$(".withdraw").forEach((b) => (b.onclick = () => run(b, async () => {
          const { error } = await sb.from("offers").delete().eq("id", b.dataset.id);
          if (error) throw error;
          delete lastMine[(myLive.find((o) => o.id === b.dataset.id) || {}).request_id];
          await reload();
        })));
      } finally { busy = false; }
    };
    const reload = () => draw().catch(console.error);
    await draw();
    startTicker(reload);
    listen("open", "requests", null, reload);
    listen("myoffers", "offers", `technician_id=eq.${p.id}`, (x) => {
      if (x.new && x.new.status === "accepted") { beep(); toast(t("customer_accepted")); location.hash = "#/job/" + x.new.request_id; return; }
      reload();
    });
    every(15000, reload);
  }

  // ---------- earnings dashboard + job history ----------
  async function viewTechJobs() {
    render(`<h1>${t("earnings")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("requests").select("*").eq("technician_id", S.profile.id).order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const all = data || [];
    const done = all.filter((r) => r.status === "done");
    const net = (r) => Number(r.final_price || 0) - Number(r.commission || 0);
    const at = (r) => new Date(r.done_at || r.created_at);
    const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
    const today = sod(new Date());
    const weekStart = new Date(today.getTime() - 6 * 864e5);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const sum = (arr, f) => arr.reduce((s, r) => s + f(r), 0);
    const wk = done.filter((r) => at(r) >= weekStart), mo = done.filter((r) => at(r) >= monthStart);
    const days = [...Array(7)].map((_, i) => {
      const d = new Date(weekStart.getTime() + i * 864e5);
      const v = sum(done.filter((r) => sod(at(r)).getTime() === d.getTime()), net);
      return { d, v };
    });
    const max = Math.max(1, ...days.map((x) => x.v));
    const started = all.filter((r) => r.status !== "cancelled").length;
    const dayLbl = (d) => d.toLocaleDateString(LANG === "ar" ? "ar-EG" : "en-GB", { weekday: "short" });
    $("#list").innerHTML = `
      <div class="earn-hero">
        <div class="row between"><div><div class="small" style="color:#AEB7C6">${t("this_week")}</div><div class="price" style="color:#fff;font-size:32px">${money(sum(wk, net))}</div></div>
          <div style="text-align:end"><div class="small" style="color:#AEB7C6">${t("this_month")}</div><div class="price" style="color:#7FE0B8;font-size:20px">${money(sum(mo, net))}</div></div></div>
        <div class="bars">${days.map((x, i) => `<div class="bar-col ${i === 6 ? "today" : ""}"><span class="bv">${x.v ? num(Math.round(x.v)) : ""}</span><div class="bar-fill" style="height:${Math.max(4, (x.v / max) * 100)}%"></div><span class="bl">${dayLbl(x.d)}</span></div>`).join("")}</div>
        <div class="small" style="color:#AEB7C6;margin-top:4px">${t("last7")} • ${t("net_earn")}</div>
      </div>
      <div class="kpis">
        <div class="card"><div class="num">${money(sum(done, net))}</div><div class="muted small">${t("all_time")} • ${t("net_earn")}</div></div>
        <div class="card"><div class="num">${done.length ? money(sum(done, net) / done.length) : "—"}</div><div class="muted small">${t("avg_job")}</div></div>
        <div class="card"><div class="num">★ ${num(Number(S.profile.rating_avg || 0).toFixed(1))}</div><div class="muted small">${t("rating")} (${num(S.profile.rating_count || 0)})</div></div>
        <div class="card"><div class="num">${started && done.length ? num(Math.round((done.length / started) * 100)) + "%" : "—"}</div><div class="muted small">${t("completion")}</div></div>
        <div class="card"><div class="num">${money(sum(done, (r) => Number(r.final_price || 0)))}</div><div class="muted small">${t("gross")}</div></div>
        ${FREE() ? "" : `<div class="card"><div class="num">${money(sum(done, (r) => Number(r.commission || 0)))}</div><div class="muted small">${t("fees")}</div></div>`}
      </div>
      <h2>${t("nav_jobs")}</h2>` +
      (all.length ? all.map((r) => `
        <a class="card click list-item" href="#/job/${r.id}">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow">
            <div class="row between"><b>${esc(jobName(r))}</b>${badge(r.status)}</div>
            <div class="row between"><span class="muted small">${timeAgo(r.created_at)}${qtyText(r) ? " • " + qtyText(r) : ""}</span><b>${money(r.final_price)}</b></div>
          </div>
        </a>`).join("") : `<div class="empty">${ic("tools")}<div>${t("no_jobs")}</div></div>`);
  }

  // ---------- one job (technician) ----------
  async function viewTechJob(id) {
    await loadSuppliers();
    let disposeLive = null, busy = false;
    const draw = async () => {
      if (busy) return; busy = true;
      try {
        const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
        if (error) throw error;
        S.jobTab = r.status === "open" ? "#/" : "#/myjobs"; markTab(S.jobTab);
        if (disposeLive) { disposeLive(); disposeLive = null; }
        const [cpm, cPhone] = await Promise.all([profilesMap([r.customer_id]), getContact(r.id, r.status)]);
        const cust = cpm[r.customer_id] || {};
        const next = nextStep(r);
        const jt = reqJob(r);
        const live = LIVE.includes(r.status);
        if (live) startBroadcast(r.id); else if (S.track.reqId === r.id) stopBroadcast();
        const reviewEnd = r.review_at ? new Date(r.review_at).getTime() + reviewSec(r) * 1000 : 0;
        S.maps.forEach((m) => m.remove()); S.maps = [];
        render(`
          <div class="row" style="margin-bottom:12px">
            ${backBtn("#/myjobs")}${svcIcon(r.service, "li-ic")}
            <div class="grow"><h3>${esc(jobName(r))}</h3><div class="muted small">${timeAgo(r.created_at)}${qtyDesc(r) ? " • " + qtyDesc(r) : ""}</div></div>
            ${badge(r.status)}
          </div>
          ${r.status !== "done" && r.status !== "cancelled" ? `
          <div class="track-wrap">
            <div id="jmap" class="map track-map"></div>
            ${live ? `<div class="eta-chip" id="eta"><span class="muted small">${t("tracking_wait")}</span></div>
              <a class="nav-fab" href="#/nav/${r.id}">${ic("nav")} ${t("nav_open")}</a>` : ""}
          </div>` : ""}
          <div class="card">
            <div class="row top">
              ${avatar(cust)}
              <div class="grow"><h3>${esc(cust.full_name || t("the_customer"))}</h3><div class="muted small">${ic("pin", "sm")} ${esc(r.address)}</div></div>
              <div style="text-align:end"><div class="price-lg">${money(r.final_price)}</div>
                ${Number(r.credit_used) > 0 ? `<div class="muted xsmall">${t("pay_cash")}: <b>${money(Number(r.final_price) - Number(r.credit_used))}</b></div>` : ""}</div>
            </div>
            ${Number(r.credit_used) > 0 ? `<div class="guide small">${ic("gift", "xs")} ${t("promo_credit_tech", { n: money(r.credit_used) })}</div>` : ""}
            ${(r.final_price || r.quote_only) && r.status !== "cancelled" ? techEarn(r, Number(r.final_price), r.commission != null && Number(r.final_price) ? Math.round(Number(r.commission) / Number(r.final_price) * 100) : Number(r.repeat_customer ? S.settings.repeat_commission_pct ?? S.settings.commission_pct : S.settings.commission_pct)) : ""}
            ${answersHtml(r)}
            <div style="margin-top:10px">${esc(r.description)}</div>
            ${r.video_path ? `<button class="btn light small vid" data-p="${esc(r.video_path)}" style="margin-top:8px">${ic("play", "sm")} ${t("video_watch")}</button>` : ""}${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
            ${trackStepper(r.status, r.quote_only, r.service)}
            ${r.repeat_customer && !FREE() ? `<div class="repeat-note">${ic("refresh", "xs")} ${t("repeat_job", { n: num(S.settings.repeat_commission_pct) })}</div>` : ""}
            ${CHAT_OPEN.includes(r.status) ? `${!cPhone ? `<div class="lock-note">${ic("shield", "xs")} ${t("phone_locked_t")}</div>` : ""}<div class="row">
              ${callBtn(cPhone, t("call"))}
              <a class="btn light small grow chat-btn" href="#/chat/${r.id}">${ic("chat", "sm")} ${t("chat")} <span class="dot-n hidden" id="chatN"></span></a>
            </div>` : ""}
          </div>
          ${r.status === "working" && r.working_at && Date.now() > new Date(r.working_at).getTime() + ((estMinutes(r) ? Math.round(estMinutes(r) * 1.25) : 105) + 15) * 60000 ? `<div class="parts-done wait">${ic("clock", "sm")}<div class="grow"><b>${t("overdue_t")}</b><div class="xsmall">${t("overdue_sub")}</div></div></div>` : ""}
          ${inspectionClosedHtml(r, "tech")}${qtyCard(r, "tech")}${agreeCard(r, "tech")}
          ${r.inspection_only ? "" : next === "working" && (qtyGate(r) || !r.agreed_at) ? `<button class="btn" disabled>${t(qtyGate(r) ? "qty_gate_btn" : "agree_gate_btn")}</button>` : next === "review" && matList(r).length && !r.parts_mode
            ? `<div class="parts-done wait">${ic("clock", "sm")}<div class="grow"><b>${t("parts_waiting")}</b><div class="xsmall">${t("finish_after_parts")}</div></div></div><button class="btn ok" disabled>${finishBonus(r.final_price, Number(r.commission) || 0) > 0 ? t("next_review_bonus", { n: money(finishBonus(r.final_price, Number(r.commission) || 0)) }) : t("next_review")}</button>`
            : next ? `<button class="btn ${next === "review" ? "ok" : ""}" id="next">${next === "review" && finishBonus(r.final_price, Number(r.commission) || 0) > 0 ? t("next_review_bonus", { n: money(finishBonus(r.final_price, Number(r.commission) || 0)) }) : next === "done" ? t("q_done") : t("next_" + next + (next === "arrived" && r.service === "cleaning" ? "_cl" : ""))}</button>` : ""}
          ${r.status === "review" && r.review_hold ? `<div class="card hold-card">
              <div class="row"><div class="li-ic hold-ic">${ic("flag")}</div><div class="grow"><h3>${t("hold_tech_t")}</h3><div class="muted small">${t("hold_tech_sub")}</div></div></div>
              <a class="btn light small" href="#/chat/${r.id}">${ic("chat", "sm")} ${t("hold_read")}</a>
              <button class="btn ok" id="resolve">${ic("check", "sm")} ${t("note_fixed")}</button>
            </div>` : r.status === "review" ? `<div class="card center review-wait">
              ${ring(reviewEnd, reviewSec(r) * 1000, t("review_waiting"))}
              <div class="muted small">${t("review_wait_sub")}</div>
              ${reviewEnd <= Date.now() ? `<button class="btn" id="close">${t("next_done")}</button>` : ""}
            </div>` : ""}
          ${r.status === "done" ? `<div class="card hidden" id="wclaimT" style="border:1.5px solid #F59E0B33"></div>` : ""}
          ${r.status === "done" ? `<div class="card center">${ic("check", "lg")}<h3>${t(r.quote_only ? "q_done" : "job_done")}</h3>${Number(r.commission) > 0 ? `<div class="muted small">${t("commission_taken", { n: money(r.commission) })}</div>` : ""}
              <a class="btn light" href="#/receipt/${r.id}">${ic("receipt", "sm")} ${t("view_receipt")}</a></div>` : ""}
          ${checklist(jt).length && r.status !== "done" ? `<div class="card"><div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><h3>${t("inspect_title")}</h3><div class="muted small">${t("inspect_preview_sub")}</div></div></div>${checklistBlock(jt, false)}</div>` : ""}
          ${r.status !== "cancelled" && (r.status !== "done" || matList(r).length) ? materialsCard(r, "tech") : ""}
`);
        bindMaterials(r); bindQty(r); bindAgree(r);
        if ($("#jmap")) disposeLive = mountTechMap(r, live);
        if (CHAT_OPEN.includes(r.status)) chatBadge(r.id);
        if ($("#next")) $("#next").onclick = (e) => run(e.currentTarget, async () => {
          if (next === "review" && !(await confirmBox(t("review_q"), t("review_sub"), t("review_ok")))) return;
          if (next === "done" && !(await confirmBox(t("q_done_q"), t("q_done_s"), t("q_done")))) return;
          if (next === "on_the_way") startBroadcast(r.id);
          const { error: e2 } = await sb.rpc("update_job_status", { p_request: r.id, p_status: next });
          if (e2) throw e2;
          if (next === "review") { const fb = finishBonus(r.final_price, Number(r.commission) || 0); if (fb > 0) toast(t("bonus_added", { n: money(fb) })); }
          if (next === "on_the_way") { location.hash = "#/nav/" + r.id; return; }
          await draw();
        });
        if ($("#wclaimT")) mountClaim($("#wclaimT"), r.id, "tech");
        if ($("#resolve")) $("#resolve").onclick = (e) => run(e.currentTarget, async () => {
          if (!(await confirmBox(t("note_fixed_q"), t("note_fixed_sub"), t("note_fixed")))) return;
          const { error } = await sb.rpc("resolve_note", { p_request: r.id });
          if (error) throw error;
          toast(t("note_fixed_ok")); router();
        });
        if ($("#close")) $("#close").onclick = (e) => run(e.currentTarget, async () => {
          const { error: e2 } = await sb.rpc("update_job_status", { p_request: r.id, p_status: "done" });
          if (e2) throw e2;
          await draw();
        });
      } finally { busy = false; }
    };
    await draw();
    startTicker(() => draw().catch(console.error));
    listen("job", "requests", `id=eq.${id}`, () => draw().catch(console.error), "UPDATE");
    listen("msgs", "messages", `request_id=eq.${id}`, () => chatBadge(id), "INSERT");
  }

  // small live map on the job page: my position -> customer, route + ETA
  function mountTechMap(r, live) {
    const dest = [r.lat, r.lng];
    const map = makeMap($("#jmap"), dest, 15, { gmaps: () => gmRoute(dest, S.lastLoc) });
    L.marker(dest, { icon: pinIcon("home", "#0B1526") }).addTo(map);
    if (!live) return () => {};
    let me = null, route = null, layers = [], prev = null, stopped = false;
    const upd = async (pos) => {
      if (stopped) return;
      if (!me) { me = L.marker(pos, { icon: carIcon(), zIndexOffset: 500 }).addTo(map); map.fitBounds(L.latLngBounds([pos, dest]), { padding: [50, 50] }); }
      else { rotateCar(me, bearing(prev || pos, pos)); glide(me, pos); }
      prev = pos;
      const rem0 = route && remaining(route, pos);
      if (!route || (rem0 && rem0.off > 0.1)) { route = await fetchRoute(pos, dest); layers = drawRoute(map, route.coords, layers); }
      const rem = remaining(route, pos);
      if ($("#eta") && rem) $("#eta").innerHTML = `<span class="eta-big">${digits(rem.min)}<small>${minW(rem.min)}</small></span><span class="muted small">${fmtDist(rem.km)}</span><span class="live-tag">${t("live")}</span>`;
    };
    if (S.lastLoc) upd(S.lastLoc);
    else getPosition().then(upd).catch(() => {});
    const iv = setInterval(() => { if (S.lastLoc) upd(S.lastLoc); }, TRACK_MS);
    S.timers.push(iv);
    return () => { stopped = true; clearInterval(iv); };
  }

  // ======================= IN-APP NAVIGATION (technician) =======================
  async function viewNavigation(id) {
    const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
    if (error) throw error;
    if (!LIVE.includes(r.status)) { location.hash = "#/job/" + id; return; }
    startBroadcast(r.id);
    document.body.classList.add("nav-mode");
    const dest = [r.lat, r.lng];
    render(`
      <div class="nav-view">
        <div id="nmap" class="nav-map"></div>
        <div class="nav-top">
          <div class="nav-turn" id="turn"><div class="turn-ic">${ic("nav")}</div><div class="grow"><div class="turn-dist" id="tdist">—</div><div class="turn-txt" id="ttxt">${t("nav_recalc")}</div></div></div>
        </div>
        <button class="nav-close" id="nclose">${ic("close")}</button>
        <button class="nav-follow on" id="follow">${ic("locate")}</button>
        <div class="nav-bottom">
          <div class="row between">
            <div><div class="nav-eta" id="neta">—</div><div class="muted small" id="nsub"></div></div>
            <a class="btn light small" style="width:auto;margin:0" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}&travelmode=driving">${ic("link", "xs")} ${t("nav_google")}</a>
          </div>
          <div class="nav-hint muted xsmall" id="nhint">${ic("bolt", "xs")} ${t("nav_screen")}</div>
          ${["assigned", "on_the_way", "arrived"].includes(r.status) ? `<button class="btn ok" id="arr">${ic("pin", "sm")} ${t("next_working")}</button>` : ""}
        </div>
      </div>`, true);
    try { if ("wakeLock" in navigator) S.wake = await navigator.wakeLock.request("screen"); } catch (e) { /* not supported */ }
    const map = makeMap($("#nmap"), S.lastLoc || dest, 17, { zoomControl: false, gmaps: () => gmRoute(dest, S.lastLoc) });
    L.marker(dest, { icon: pinIcon("home", "#0B1526") }).addTo(map);
    let me = null, route = null, layers = [], stepIdx = 0, follow = true, prev = null, routing = false, lastRoute = 0;
    $("#follow").onclick = () => { follow = !follow; $("#follow").classList.toggle("on", follow); if (follow && prev) map.setView(prev, 17); };
    map.on("dragstart", () => { follow = false; $("#follow").classList.remove("on"); });
    $("#nclose").onclick = () => { location.hash = "#/job/" + id; };

    const mvText = (st) => {
      const m = st.maneuver || {};
      const name = st.name ? " " + t("onto", { s: esc(st.name) }) : "";
      if (m.type === "arrive") return t("mv_arrive");
      if (m.type === "depart") return t("mv_depart") + name;
      if (m.type === "roundabout" || m.type === "rotary") return t("mv_roundabout", { n: num(m.exit || 1) }) + name;
      const mod = (m.modifier || "straight").replace(" ", "_");
      const key = { left: "mv_left", right: "mv_right", slight_left: "mv_slight_left", slight_right: "mv_slight_right", sharp_left: "mv_sharp_left", sharp_right: "mv_sharp_right", uturn: "mv_uturn", straight: "mv_straight" }[mod] || "mv_straight";
      return t(key) + name;
    };
    const turnDeg = (st) => {
      const mod = ((st.maneuver || {}).modifier || "straight");
      return { left: -90, right: 90, "slight left": -45, "slight right": 45, "sharp left": -135, "sharp right": 135, uturn: 180, straight: 0 }[mod] || 0;
    };
    const paint = (pos) => {
      if (!route) return;
      const rem = remaining(route, pos);
      const steps = route.steps || [];
      // advance to the next manoeuvre once we pass it
      while (stepIdx < steps.length - 1) {
        const loc = steps[stepIdx + 1].maneuver.location;
        if (dKm(pos, [loc[1], loc[0]]) < 0.025) stepIdx++; else break;
      }
      const nxt = steps[Math.min(stepIdx + 1, steps.length - 1)];
      if (nxt) {
        const loc = nxt.maneuver.location;
        const dd = dKm(pos, [loc[1], loc[0]]);
        $("#tdist").textContent = dd < 1 ? t("in_m", { n: num(Math.max(10, Math.round(dd * 100) * 10)) }) : t("in_km", { n: num(dd.toFixed(1)) });
        $("#ttxt").innerHTML = mvText(nxt);
        const ti = $("#turn .turn-ic svg"); if (ti) ti.style.transform = `rotate(${turnDeg(nxt)}deg)`;
      } else if (!route.ok) {
        $("#tdist").textContent = fmtDist(dKm(pos, dest));
        $("#ttxt").textContent = t("route_approx");
      }
      if (rem) {
        const arrive = new Date(Date.now() + rem.min * 60000);
        $("#neta").innerHTML = `${digits(rem.min)} <small>${minW(rem.min)}</small>`;
        $("#nsub").textContent = `${fmtDist(rem.km)} • ${fmtTime(arrive)}`;
        if (rem.km < 0.15) $("#nhint").innerHTML = `${ic("pin", "xs")} ${t("nav_close_hint")}`;
      }
    };
    const onPos = async (pos, heading) => {
      if (!me) { me = L.marker(pos, { icon: carIcon(), zIndexOffset: 500 }).addTo(map); }
      else { glide(me, pos, 900); }
      const hd = heading != null && !isNaN(heading) ? heading : (prev ? bearing(prev, pos) : null);
      if (hd != null && (!prev || dKm(prev, pos) > 0.003)) rotateCar(me, hd);
      prev = pos;
      if (follow) map.setView(pos, Math.max(map.getZoom(), 16), { animate: true });
      const rem = route && remaining(route, pos);
      if (!routing && (!route || (rem && rem.off > 0.06) || Date.now() - lastRoute > 120000)) {
        routing = true; lastRoute = Date.now();
        if (route) $("#ttxt").textContent = t("nav_recalc");
        route = await fetchRoute(pos, dest, true); stepIdx = 0; routing = false;
        layers = drawRoute(map, route.coords, layers);
      }
      paint(pos);
    };
    if (S.lastLoc) onPos(S.lastLoc);
    if (navigator.geolocation) {
      S.viewGeo = navigator.geolocation.watchPosition((p) => {
        const pos = [p.coords.latitude, p.coords.longitude];
        S.lastLoc = pos;
        onPos(pos, p.coords.heading).catch(console.error);
      }, (e) => toast(t("e_gps"), true), { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
    }
    if ($("#arr")) $("#arr").onclick = (e) => run(e.currentTarget, async () => {
      if (r.status !== "arrived") {
        const { error: e2 } = await sb.rpc("update_job_status", { p_request: r.id, p_status: "arrived" });
        if (e2) throw e2;
      }
      stopBroadcast(); location.hash = "#/job/" + r.id;
    });
  }

  async function viewWallet() {
    const p = S.profile;
    render(`
      <div class="hero">
        <div style="color:#AEB7C6">${t("balance")}</div>
        <div class="price" id="bal" style="color:#fff;font-size:34px">${money(p.wallet_balance)}</div>
        <div class="small" style="color:#AEB7C6">${t("commission_line", { n: num(S.settings.commission_pct) })}</div>
        <div class="bal-cover">${ic("check", "xs")} ${t("bal_covers", { n: money(balCovers(p.wallet_balance)) })}</div>
      </div>
      <div class="card">
        <h3>${t("topup")}</h3>
        <div class="guide">${esc(CFG.PAYMENT_INFO)}</div>
        <label>${t("amount")}</label><input id="amt" type="number" inputmode="numeric" />
        <label>${t("method")}</label>
        <div class="seg" id="mth">${["Vodafone Cash", "InstaPay", "Fawry"].map((m, i) => `<button data-m="${m}" class="${i === 0 ? "on" : ""}">${m}</button>`).join("")}</div>
        <label>${t("receipt")}</label>${photoTile("shot", t("receipt_pick"))}
        <button class="btn" id="send">${t("send_topup")}</button>
      </div>
      <h2>${t("transactions")}</h2><div id="tx"><div class="loading"><div class="spinner"></div></div></div>`);
    let method = "Vodafone Cash";
    $$("#mth button").forEach((b) => (b.onclick = () => { method = b.dataset.m; $$("#mth button").forEach((x) => x.classList.toggle("on", x === b)); }));
    const draw = async () => {
      const [{ data: tx }, { data: me }] = await Promise.all([
        sb.from("wallet_tx").select("*").eq("technician_id", p.id).order("created_at", { ascending: false }).limit(50),
        sb.from("profiles").select("wallet_balance").eq("id", p.id).single(),
      ]);
      if (me) { S.profile.wallet_balance = me.wallet_balance; $("#bal").textContent = money(me.wallet_balance); setNav(); }
      const st = { pending: "amber", approved: "ok", rejected: "red" };
      $("#tx").innerHTML = (tx || []).length ? `<div class="card">${tx.map((x) => `
        <div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
          <div><b>${t("tx_" + x.type)}</b><div class="muted small">${timeAgo(x.created_at)}</div></div>
          <div style="text-align:end"><b style="color:${x.amount < 0 ? "var(--red)" : "var(--ok)"};direction:ltr;display:inline-block">${x.amount > 0 ? "+" : ""}${num(Number(x.amount))}</b>
          <div><span class="badge ${st[x.status]}">${t(x.status)}</span></div></div>
        </div>`).join("")}</div>` : `<div class="empty">${ic("wallet")}<div>${t("no_tx")}</div></div>`;
    };
    await draw();
    bindPhotoTile("shot");
    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const amount = Number($("#amt").value);
      if (!(amount > 0)) throw new Error(t("e_amount"));
      if (!$("#shot").files[0]) throw new Error(t("e_receipt"));
      const path = await upload("private", $("#shot").files[0], "topup");
      const { error } = await sb.from("wallet_tx").insert({ technician_id: p.id, type: "topup", amount, method, screenshot_path: path, status: "pending" });
      if (error) throw error;
      $("#amt").value = ""; resetPhotoTile("shot");
      toast(t("topup_sent"));
      await draw();
    });
    every(20000, () => draw().catch(console.error));
  }
  // ======================= ADMIN =======================
  async function viewAdmin(tab) {
    if (tab === "more") return adminMore();
    if (tab === "topups") return adminTopups();
    if (tab === "requests") return adminRequests();
    if (tab === "reports") return adminReports();
    if (tab === "settings") return adminSettings();
    if (tab === "stats") return adminStats();
    if (tab === "suppliers") return adminSuppliers();
    if (tab === "promos") return adminPromos();
    return adminTechs();
  }

  function adminMore() {
    const item = (href, i, k) => `<a class="card click list-item" href="${href}"><div class="li-ic" style="background:#0B1526">${ic(i)}</div><b class="grow">${t(k)}</b>${ic("chev", "rtl-flip")}</a>`;
    render(`<h1>${t("dashboard")}</h1>
      ${item("#/admin/stats", "chart", "stats")}
      ${item("#/admin/settings", "gear", "pricing")}
      ${item("#/admin/reports", "alert", "reports")}
      ${item("#/admin/suppliers", "store", "sup_admin")}
      ${item("#/admin/promos", "gift", "promos_admin")}
      ${item("#/help", "help", "help")}
      ${item("#/profile", "user", "nav_profile")}`);
  }

  async function adminTechs() {
    render(`<h1>${t("techs")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.rpc("admin_profiles", { p_role: "technician" });
    if (error) throw error;
    const order = { pending: 0, approved: 1, blocked: 2 };
    data.sort((a, b) => order[a.status] - order[b.status]);
    // how often each technician raised the scope at the inspection
    const { data: js } = await sb.from("requests").select("technician_id,qty_status,scope_mult").in("technician_id", data.map((x) => x.id)).not("status", "in", "(open,cancelled)").limit(5000);
    const sc = {}; (js || []).forEach((q) => { const o = (sc[q.technician_id] = sc[q.technician_id] || { n: 0, up: 0 }); o.n++; if (Number(q.scope_mult) > 1 && q.qty_status !== null) o.up++; });
    const rows = await Promise.all(data.map(async (x) => {
      const [f, b] = await Promise.all([signedUrl(x.id_front_path), signedUrl(x.id_back_path)]);
      const flagged = x.rating_count >= 5 && Number(x.rating_avg) < 3;
      const so = sc[x.id] || { n: 0, up: 0 }, manyUps = so.n >= 5 && so.up / so.n > 0.4;
      return `<div class="card">
        <div class="row top">
          <div class="avatar">${initial(x.full_name)}</div>
          <div class="grow"><h3>${esc(x.full_name)}</h3>
            <div class="muted small" style="direction:ltr;text-align:start">${esc(x.phone)}</div>
            <div class="small">${(x.services || []).map(svcName).join(" • ")} • ${esc(x.area)}</div></div>
          <span class="badge ${x.status === "pending" ? "amber" : x.status === "blocked" ? "red" : "ok"}">${t("t_" + x.status)}</span>
        </div>
        <div class="small" style="margin-top:6px">${stars(x.rating_avg, x.rating_count)} • ${nJobs(x.jobs_count)} • ${t("balance_n", { n: money(x.wallet_balance) })} ${flagged ? `<span class="badge red">${t("low_rating")}</span>` : ""}</div>
        ${so.up ? `<div class="small ${manyUps ? "" : "muted"}" style="margin-top:4px">${t("scope_ups", { a: num(so.up), b: num(so.n) })} ${manyUps ? `<span class="badge amber">${t("scope_ups_flag")}</span>` : ""}</div>` : ""}
        ${x.bio ? `<div class="muted small" style="margin-top:6px">${esc(x.bio)}</div>` : ""}
        ${(x.work_photos || []).length ? `<div class="small" style="margin-top:10px"><b>${t("work_t")}</b></div><div class="photos">${x.work_photos.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}"/></a>`).join("")}</div><div class="small" style="margin-top:10px"><b>${t("id_photos")}</b></div>` : ""}
        <div class="photos">${f ? `<a href="${f}" target="_blank"><img src="${f}"/></a>` : ""}${b ? `<a href="${b}" target="_blank"><img src="${b}"/></a>` : ""}</div>
        <div class="row" style="margin-top:10px">
          ${x.status !== "approved" ? `<button class="btn ok small grow st" data-id="${x.id}" data-s="approved">${t("activate")}</button>` : ""}
          ${x.status !== "blocked" ? `<button class="btn ghost small grow st" data-id="${x.id}" data-s="blocked">${t("block")}</button>` : ""}
          <a class="icon-btn" href="tel:${esc(x.phone)}">${ic("phone", "sm")}</a>
        </div></div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="empty">${ic("workers")}<div>${t("no_techs")}</div></div>`;
    $$(".st").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("profiles").update({ status: b.dataset.s }).eq("id", b.dataset.id);
      if (error) throw error;
      toast(t("updated"));
      adminTechs();
    })));
  }

  async function adminTopups() {
    render(`<h1>${t("topups")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("wallet_tx").select("*").eq("type", "topup").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const techs = await profilesMap(data.map((x) => x.technician_id));
    data.sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0));
    const rows = await Promise.all(data.map(async (x) => {
      const u = await signedUrl(x.screenshot_path);
      return `<div class="card">
        <div class="row between"><h3>${esc((techs[x.technician_id] || {}).full_name || "")}</h3><span class="price">${money(x.amount)}</span></div>
        <div class="muted small">${esc(x.method)} • ${timeAgo(x.created_at)} • ${t(x.status)}</div>
        ${u ? `<div class="photos"><a href="${u}" target="_blank"><img src="${u}"/></a></div>` : ""}
        ${x.status === "pending" ? `<div class="row" style="margin-top:10px">
          <button class="btn ok small grow rv" data-id="${x.id}" data-a="1">${t("approve")}</button>
          <button class="btn ghost small grow rv" data-id="${x.id}" data-a="0">${t("reject")}</button></div>` : ""}
      </div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="empty">${ic("cash")}<div>${t("no_topups")}</div></div>`;
    $$(".rv").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.rpc("review_topup", { p_tx: b.dataset.id, p_approve: b.dataset.a === "1" });
      if (error) throw error;
      toast(t("done_ok2"));
      adminTopups();
    })));
  }

  async function adminRequests() {
    render(`<h1>${t("all_requests")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const ppl = await profilesMap(data.flatMap((r) => [r.customer_id, r.technician_id]));
      $("#list").innerHTML = data.map((r) => `<div class="card list-item">
        ${svcIcon(r.service, "li-ic")}
        <div class="grow">
          <div class="row between"><b>${esc(jobName(r))}</b>${badge(r.status)}</div>
          <div class="muted small">${ic("user", "sm")} ${esc((ppl[r.customer_id] || {}).full_name || "")} ${r.technician_id ? `• ${ic("tools", "sm")} ${esc((ppl[r.technician_id] || {}).full_name || "")}` : ""} • ${timeAgo(r.created_at)}</div>
          <div class="small">${money(r.final_price || r.offered_price)} ${r.commission ? `• ${t("commission_n", { n: money(r.commission) })}` : ""}</div>
        </div></div>`).join("") || `<div class="empty">${ic("list")}<div>${t("no_all")}</div></div>`;
    };
    await draw();
    listen("allreq", "requests", null, () => draw().catch(console.error));
  }

  async function adminReports() {
    render(`<h1>${t("reports")}</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("reports").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const ppl = await profilesMap(data.flatMap((r) => [r.reporter_id, r.reported_id].filter(Boolean)));
    await Promise.all(Object.keys(ppl).map(async (uid) => { const { data: ph } = await sb.rpc("admin_phone", { p_user: uid }); ppl[uid].phone = ph || ""; }));
    $("#list").innerHTML = data.map((r) => `<div class="card">
      <div class="row between"><h3>${esc((ppl[r.reporter_id] || {}).full_name || "")}</h3><span>${r.kind === "warranty" ? `<span class="badge violet">${t("k_warranty")}</span> ` : ""}<span class="badge ${r.status !== "closed" ? "amber" : "ok"}">${r.kind === "warranty" ? t("w_" + r.status) : t(r.status === "open" ? "r_open" : "r_closed")}</span></span></div>
      ${r.kind === "user" ? `<div class="small" style="color:#C0392B;font-weight:700">${t("k_user")} • ${esc(t("rep_on", { n: [(ppl[r.reported_id] || {}).full_name, (ppl[r.reported_id] || {}).phone].filter(Boolean).join(" • ") }))}</div>` : ""}
      <div style="white-space:pre-line">${esc(r.body)}</div>
      <div class="muted small" style="direction:ltr;text-align:start">${esc((ppl[r.reporter_id] || {}).phone || "")} • ${timeAgo(r.created_at)}</div>
      ${r.status !== "closed" ? `<button class="btn light small close-r" data-id="${r.id}" style="margin-top:10px">${t("close_report")}</button>` : ""}
    </div>`).join("") || `<div class="empty">${ic("check")}<div>${t("no_reports")}</div></div>`;
    $$(".close-r").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("reports").update({ status: "closed" }).eq("id", b.dataset.id);
      if (error) throw error;
      adminReports();
    })));
  }

  async function adminSettings() {
    await loadSettings();
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data: recent } = await sb.from("requests").select("job_type_id,final_price").not("final_price", "is", null).gte("created_at", since).limit(5000);
    const avg = {};
    (recent || []).forEach((r) => { (avg[r.job_type_id] = avg[r.job_type_id] || []).push(Number(r.final_price)); });
    const st = S.settings;
    const { data: sugg } = await sb.from("price_suggestions").select("*").eq("status", "pending").order("created_at", { ascending: false });
    const areaName = (j, a) => { if (a == null) return ""; const f = jtFactors(j).find((x) => x.k === "AREA"); return f && f.o[a] ? fText(f.o[a]) : ""; };
    const suggHtml = `<div class="card">
        <div class="row between"><h3>${t("sugg_prices_t")}</h3>
          <select id="learnMode" style="width:auto;padding:6px 10px"><option value="suggest" ${st.learn_mode !== "auto" ? "selected" : ""}>${t("learn_suggest")}</option><option value="auto" ${st.learn_mode === "auto" ? "selected" : ""}>${t("learn_auto")}</option></select></div>
        <div class="muted small" style="margin:4px 0 8px">${t("sugg_prices_sub")}</div>
        ${(sugg || []).map((x) => { const j = jobType(x.job_type_id); if (!j) return ""; const up = Number(x.new_price) > Number(x.old_price); return `<div class="row between" style="padding:10px 0;border-top:1px solid var(--line);gap:8px;align-items:center">
          <div class="grow"><b>${esc(jtName(j))}</b>${x.area != null ? ` <span class="badge">${esc(areaName(j, x.area))}</span>` : ""}
            <div class="small">${money(x.old_price)} ← <b style="color:${up ? "var(--warn,#B45309)" : "var(--brand)"}">${money(x.new_price)}</b>${j.unit !== "job" ? ` / ${esc(uLabel(j))}` : ""}</div>
            <div class="muted xsmall">${t("sugg_prices_basis", { n: num(x.samples) })}</div></div>
          <button class="btn small ps" data-id="${x.id}" data-a="1">${t("approve")}</button><button class="btn light small ps" data-id="${x.id}" data-a="0">${t("reject")}</button></div>`; }).join("") || `<div class="muted small">${t("sugg_prices_none")}</div>`}
      </div>`;
    render(`<h1>${t("pricing")}</h1>
      ${suggHtml}
      <div class="card">
        <label style="margin-top:0">${t("commission_pct")}</label><input id="pct" type="number" value="${st.commission_pct}" />
        <label>${t("discount_pct")}</label><input id="disc" type="number" value="${st.discount_pct}" />
        <label>${t("inspection_fee")}</label><input id="inspfee" type="number" value="${st.inspection_fee ?? 150}" />
        <label>${t("scope_mult_2")}</label><input id="scm2" type="number" step="0.1" value="${st.scope_mult_2 ?? 1.5}" />
        <label>${t("scope_mult_3")}</label><input id="scm3" type="number" step="0.1" value="${st.scope_mult_3 ?? 2.5}" />
        <label>${t("max_offer_up_pct")}</label><input id="maxpct" type="number" value="${st.max_offer_up_pct ?? 50}" />
        <label>${t("max_offer_min")}</label><input id="maxmin" type="number" value="${st.max_offer_min ?? 150}" />
        <label>${t("max_offer_add")}</label><input id="maxadd" type="number" value="${st.max_offer_add ?? 1000}" />
        <label>${t("min_pct")}</label><input id="minp" type="number" value="${st.min_offer_pct}" />
        <label>${t("repeat_pct")}</label><input id="reppct" type="number" value="${st.repeat_commission_pct ?? 5}" />
        <label>${t("referral_reward")}</label><input id="refr" type="number" value="${st.referral_reward ?? 50}" />
        <div class="guide">${t("pricing_example")}</div>
      </div>
      <h2>${t("market_prices")}</h2>
      <div class="muted small" style="margin-bottom:8px">${t("real_avg_note")}</div>
      ${Object.keys(SERVICES).map((k) => `<div class="card"><div class="row" style="margin-bottom:6px">${svcIcon(k, "li-ic")}<h3>${svcName(k)}</h3></div>
        <table>${S.jobTypes.filter((j) => j.service === k && !j.archived).map((j) => {
          const a = avg[j.id]; const m = a ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
          if (j.quote_only) return `<tr><td colspan="3"><b>${esc(jtName(j))}</b><div class="muted small">${t("q_fee")}: ${money(j.market_price)}</div></td></tr>`;
          return `<tr>
            <td>${esc(jtName(j))}${j.unit !== "job" ? ` <span class="unit-tag">/${t("u_" + j.unit)}</span>` : ""}<div class="muted small">${m ? t("real_avg", { n: money(m), c: num(a.length) }) : t("no_data")} • ${t("app_n", { n: money(shownMarket(Number(j.market_price))) })}</div></td>
            <td style="width:100px"><input type="number" class="mp" data-id="${j.id}" value="${Number(j.market_price)}" style="padding:10px" /></td>
            <td style="width:52px"><label class="toggle" style="width:44px;height:26px;margin:0"><input type="checkbox" class="act" data-id="${j.id}" ${j.active ? "checked" : ""} /><i></i></label></td>
          </tr>`;
        }).join("")}</table>
        <div class="row" style="margin-top:10px">
          <input class="grow" id="nn-${k}" placeholder="${t("new_job")}" />
          <input style="width:90px" id="np-${k}" type="number" placeholder="${t("price")}" />
          <select id="nu-${k}" style="width:74px">${["job", "m2", "m", "point", "unit", "day", "trip"].map((u) => `<option value="${u}">${u === "job" ? "—" : t("u_" + u)}</option>`).join("")}</select>
          <button class="btn light small add" data-s="${k}">${t("add")}</button>
        </div></div>`).join("")}
      <button class="btn" id="save">${t("save_all")}</button>`);
    $$(".add").forEach((b) => (b.onclick = () => run(b, async () => {
      const k = b.dataset.s, name = $("#nn-" + k).value.trim(), market_price = Number($("#np-" + k).value);
      if (!name || !(market_price > 0)) throw new Error(t("e_newjob"));
      const { error } = await sb.from("job_types").insert({ service: k, name_ar: name, name_en: name, market_price, unit: $("#nu-" + k).value, sort: 50 });
      if (error) throw error;
      toast(t("added"));
      adminSettings();
    })));
    $$(".ps").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.rpc("decide_price_suggestion", { p_id: Number(b.dataset.id), p_approve: b.dataset.a === "1" });
      if (error) throw error;
      toast(t("saved")); adminSettings();
    })));
    $("#learnMode").onchange = async (e) => { const { error } = await sb.from("settings").update({ learn_mode: e.target.value }).eq("id", 1); if (error) toast(errMsg(error), true); else { S.settings.learn_mode = e.target.value; toast(t("saved")); } };
    $("#save").onclick = (e) => run(e.currentTarget, async () => {
      const { error } = await sb.from("settings").update({
        commission_pct: Number($("#pct").value), discount_pct: Number($("#disc").value), max_offer_add: Number($("#maxadd").value), max_offer_up_pct: Number($("#maxpct").value), inspection_fee: Number($("#inspfee").value), scope_mult_2: Number($("#scm2").value), scope_mult_3: Number($("#scm3").value), max_offer_min: Number($("#maxmin").value), min_offer_pct: Number($("#minp").value), referral_reward: Number($("#refr").value), repeat_commission_pct: Number($("#reppct").value),
      }).eq("id", 1);
      if (error) throw error;
      for (const inp of $$(".mp")) {
        const id = Number(inp.dataset.id);
        const j = jobType(id);
        const active = $(`.act[data-id="${id}"]`).checked;
        if (Number(inp.value) !== Number(j.market_price) || active !== j.active) {
          const { error: e2 } = await sb.from("job_types").update({ market_price: Number(inp.value), active }).eq("id", id);
          if (e2) throw e2;
        }
      }
      toast(t("saved"));
      adminSettings();
    });
  }

  async function adminStats() {
    render(`<h1>${t("stats")}</h1><div id="k"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data: reqs } = await sb.from("requests").select("status,final_price,commission,created_at").limit(5000);
    const { count: techs } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "technician").eq("status", "approved").is("deleted_at", null);
    const { count: custs } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer").is("deleted_at", null);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const month = new Date(today.getFullYear(), today.getMonth(), 1);
    const sum = (arr, f) => arr.reduce((s, r) => s + Number(r[f] || 0), 0);
    const agreed = (reqs || []).filter((r) => r.commission != null);
    const tday = agreed.filter((r) => new Date(r.created_at) >= today);
    const tmon = agreed.filter((r) => new Date(r.created_at) >= month);
    $("#k").className = "kpis";
    $("#k").innerHTML = [
      ["k_all", num((reqs || []).length)], ["k_agreed", num(agreed.length)],
      ["k_today", money(sum(tday, "commission"))], ["k_month", money(sum(tmon, "commission"))],
      ["k_value", money(sum(tmon, "final_price"))], ["k_total", money(sum(agreed, "commission"))],
      ["k_techs", num(techs || 0)], ["k_custs", num(custs || 0)],
    ].map(([k, v]) => `<div class="card"><div class="num">${v}</div><div class="muted small">${t(k)}</div></div>`).join("");
  }


  async function adminSuppliers() {
    render(`<div class="row" style="margin-bottom:8px">${backBtn("#/admin/more")}<h1 class="grow" style="margin:0">${t("sup_admin")}</h1></div><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const [{ data, error }, { data: brs }] = await Promise.all([
      sb.from("suppliers").select("*").order("sort"),
      sb.from("supplier_branches").select("*").order("id"),
    ]);
    if (error) throw error;
    S.suppliers = null;
    const brOf = (id) => (brs || []).filter((b) => b.supplier_id === id);
    $("#list").innerHTML = `
      <div class="card">
        <h3>${t("add")}</h3>
        <label>${t("sup_name")}</label><input id="sn"/>
        <label>${t("sup_phone")}</label><input id="sp" type="tel" style="direction:ltr"/>
        <label>WhatsApp</label><input id="sw" placeholder="${t("sup_wa_ph")}" style="direction:ltr"/>
        <label>${t("sup_web")}</label><input id="ss" type="url" style="direction:ltr"/>
        <label>${t("sup_area")}</label><input id="sa"/>
        <label>${t("sup_note")}</label><input id="so"/>
        <label>${t("sup_services")}</label>
        <div class="chips" id="sv">${Object.keys(SERVICES).map((k) => `<button class="chip" data-s="${k}">${svcName(k)}</button>`).join("")}</div>
        <button class="btn" id="add">${t("add")}</button>
      </div>
      ${(data || []).map((s) => `<div class="card">
        <div class="row between"><h3>${esc(s.name_ar)}${s.name_en ? ` <span class="muted small">${esc(s.name_en)}</span>` : ""}</h3>
          <label class="toggle" style="width:44px;height:26px;margin:0"><input type="checkbox" class="sact" data-id="${s.id}" ${s.active ? "checked" : ""}/><i></i></label></div>
        <div class="muted small">${(s.services || []).map(svcName).join(" • ")}</div>
        <div class="small" style="direction:ltr;text-align:start">${esc(s.phone)} ${s.whatsapp ? "• WA " + esc(s.whatsapp) : ""}</div>
        ${s.website ? `<a class="small" target="_blank" href="${esc(s.website)}">${esc(s.website)}</a>` : ""}
        ${s.source_url ? `<div class="muted xsmall">source: <a target="_blank" href="${esc(s.source_url)}">${esc(s.source_url.slice(0, 60))}</a></div>` : ""}
        <details style="margin-top:8px"><summary class="small"><b>${t("branches")} (${num(brOf(s.id).length)})</b></summary>
          ${brOf(s.id).map((b) => `<div class="branch-row"><span>${esc(b.name_ar)} — <span class="muted">${esc(b.address)}</span></span><a target="_blank" href="${dirUrl(b.lat, b.lng)}">${ic("pin", "xs")}</a></div>`).join("") || `<div class="muted xsmall">${t("no_branches")}</div>`}
          <div class="add-br" data-id="${s.id}">
            <input class="bn" placeholder="${t("branch_name")}" style="margin-top:8px"/>
            <input class="ba" placeholder="${t("branch_addr")}" style="margin-top:6px"/>
            <input class="bp" placeholder="${t("sup_phone")}" type="tel" style="margin-top:6px;direction:ltr"/>
            <input class="bl" placeholder="${t("branch_link")}" style="margin-top:6px;direction:ltr"/>
            <button class="btn small light addb" style="margin-top:8px">${ic("plus", "xs")} ${t("add_branch")}</button>
          </div>
        </details>
      </div>`).join("")}`;
    const chosen = new Set();
    $$("#sv .chip").forEach((b) => (b.onclick = () => { const k = b.dataset.s; chosen.has(k) ? chosen.delete(k) : chosen.add(k); b.classList.toggle("on", chosen.has(k)); }));
    $("#add").onclick = (e) => run(e.currentTarget, async () => {
      const name = $("#sn").value.trim();
      if (!name || !chosen.size) throw new Error(t("e_sup"));
      const { error: e2 } = await sb.from("suppliers").insert({
        name_ar: name, name_en: name, services: [...chosen], phone: $("#sp").value.trim(), whatsapp: $("#sw").value.replace(/[^\d]/g, ""),
        website: $("#ss").value.trim(), area_ar: $("#sa").value.trim(), area_en: $("#sa").value.trim(), note_ar: $("#so").value.trim(), note_en: $("#so").value.trim(), sort: 60,
      });
      if (e2) throw e2;
      toast(t("added")); adminSuppliers();
    });
    // accepts links like .../@30.05,31.34,17z  or  ...?q=30.05,31.34  or a plain "30.05, 31.34"
    const parseLoc = (s) => { const m = String(s).match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || String(s).match(/(?:q=|query=|ll=|destination=)(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || String(s).match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/); return m ? [Number(m[1]), Number(m[2])] : null; };
    $$(".addb").forEach((btn) => (btn.onclick = () => run(btn, async () => {
      const box = btn.closest(".add-br");
      const name = $(".bn", box).value.trim(), loc = parseLoc($(".bl", box).value);
      if (!name || !loc) throw new Error(t("e_branch"));
      const { error: e2 } = await sb.from("supplier_branches").insert({ supplier_id: Number(box.dataset.id), name_ar: name, name_en: name, address: $(".ba", box).value.trim(), phone: $(".bp", box).value.trim(), lat: loc[0], lng: loc[1] });
      if (e2) throw e2;
      toast(t("added")); adminSuppliers();
    })));
    $$(".sact").forEach((c) => (c.onchange = () => run(null, async () => {
      const { error: e2 } = await sb.from("suppliers").update({ active: c.checked }).eq("id", Number(c.dataset.id));
      if (e2) throw e2; toast(t("updated"));
    })));
  }

  async function adminPromos() {
    render(`<div class="row" style="margin-bottom:8px">${backBtn("#/admin/more")}<h1 class="grow" style="margin:0">${t("promos_admin")}</h1></div><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("promo_codes").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    $("#list").innerHTML = `
      <div class="card">
        <div class="row"><input id="pc" class="grow" placeholder="${t("promo_code_lbl")}" style="text-transform:uppercase;direction:ltr"/><input id="pa" type="number" placeholder="${t("promo_amount")}" style="width:110px"/></div>
        <label>${t("promo_max")}</label><input id="pm" type="number" value="1000"/>
        <button class="btn" id="add">${t("add")}</button>
      </div>
      ${(data || []).map((p) => `<div class="card row between">
        <div><b dir="ltr">${esc(p.code)}</b><div class="muted small">${money(p.amount)} • ${t("promo_uses", { u: num(p.used), m: num(p.max_uses) })}</div></div>
        <label class="toggle" style="width:44px;height:26px;margin:0"><input type="checkbox" class="pact" data-c="${esc(p.code)}" ${p.active ? "checked" : ""}/><i></i></label>
      </div>`).join("")}`;
    $("#add").onclick = (e) => run(e.currentTarget, async () => {
      const code = $("#pc").value.trim().toUpperCase(), amount = Number($("#pa").value);
      if (!code || !(amount > 0)) throw new Error(t("e_promo"));
      const { error: e2 } = await sb.from("promo_codes").insert({ code, amount, max_uses: Number($("#pm").value) || 1000 });
      if (e2) throw e2;
      toast(t("added")); adminPromos();
    });
    $$(".pact").forEach((c) => (c.onchange = () => run(null, async () => {
      const { error: e2 } = await sb.from("promo_codes").update({ active: c.checked }).eq("code", c.dataset.c);
      if (e2) throw e2; toast(t("updated"));
    })));
  }

  // ---------------- boot ----------------
  async function boot() {
    // invite links: inwork.vercel.app/?ref=CODE
    const ref = new URLSearchParams(location.search).get("ref");
    if (ref) localStorage.setItem("ref", ref.toUpperCase());
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    const t0 = Date.now();
    // whoever signed in once stays signed in: without internet, wait for it instead of asking to sign in again
    const saved = () => { try { return !!JSON.parse(localStorage.getItem("inwork-auth") || "null")?.refresh_token; } catch (e) { return false; } };
    const netWait = () => { const el = $("#sptag"); if (el) el.textContent = t("net_wait"); };
    const slow = setTimeout(() => { if (saved()) netWait(); }, 6000);
    for (;;) {
      const { data } = await sb.auth.getSession().catch(() => ({ data: { session: null } }));
      S.session = data.session;
      if (S.session || !saved()) break;
      netWait();
      await new Promise((done) => setTimeout(done, 4000));
    }
    clearTimeout(slow);
    if (S.session) await Promise.all([loadSettings().catch(console.error), loadSuppliers().catch(console.error)]);
    sb.auth.onAuthStateChange((ev, session) => {
      const was = !!S.session;
      S.session = session;
      setTimeout(async () => {
        if (ev === "SIGNED_OUT") { S.profile = null; stopBroadcast(); stopSharing(); location.hash = "#/"; router(); }
        else if (ev === "SIGNED_IN" && !was) {
          S.profile = null; await Promise.all([loadSettings().catch(console.error), loadSuppliers().catch(console.error)]);
          localStorage.setItem("onboarded", "1"); location.hash = "#/"; router();
        }
      }, 0);
    });
    window.addEventListener("hashchange", router);
    // notification taps open the right screen
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.url) location.hash = e.data.url; });
    await router();
    if (S.session && S.profile) enablePush(true).catch(() => {});
    setTimeout(hideSplash, Math.max(0, 1100 - (Date.now() - t0)));
  }
  boot();
})();
