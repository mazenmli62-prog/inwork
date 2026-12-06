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
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    brick: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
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
    flag: '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
    house: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9v12h14V9"/><path d="M10 21v-6h4v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  };
  const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24">${P[n] || ""}</svg>`;

  // ---------------- constants ----------------
  const SERVICES = {
    plumbing: "drop", electrical: "bolt", ac: "snow", carpentry: "saw", aluminum: "window",
    painting: "roller", plastering: "trowel", tiling: "grid", gypsum: "ceiling", insulation: "umbrella", demolition: "hammer", masonry: "brick",
  };
  const GROUPS = [
    ["grp_repairs", ["plumbing", "electrical", "ac", "carpentry", "aluminum"]],
    ["grp_finishing", ["painting", "plastering", "tiling", "gypsum", "insulation"]],
    ["grp_labour", ["masonry", "demolition"]],
  ];
  // Engineering finishing, in the order the work is done on site
  const STAGES = [
    [1, "demolition"], [2, "electrical"], [3, "plumbing"], [4, "insulation"], [5, "ac"], [6, "plastering"], [7, "plastering"],
    [8, "gypsum"], [9, "tiling"], [10, "painting"], [11, "carpentry"], [12, "electrical"], [13, "painting"], [14, "demolition"],
  ];
  const STATUS_CLS = { open: "amber", assigned: "blue", on_the_way: "blue", arrived: "blue", working: "blue", review: "violet", done: "ok", cancelled: "red" };
  // Simplified flow: accepting an offer means the technician is on the way; tapping "arrived" means work has started.
  // ("assigned" and "arrived" remain only for requests created before this change.)
  const JOB_FLOW = ["on_the_way", "working", "review", "done"];
  const FLOW_OF = { assigned: "on_the_way", arrived: "working" };
  const NEXT_STEP = { assigned: "working", on_the_way: "working", arrived: "working", working: "review" };
  const LIVE = ["assigned", "on_the_way", "arrived"];
  const CHAT_OPEN = ["assigned", "on_the_way", "arrived", "working", "review"];
  const WHENS = ["now", "today", "tomorrow"];
  const RADIUS_KM = 5;
  const SEARCH_SEC = 600;          // customer search window
  const OFFER_SEC = 60;            // each offer lives 60 seconds
  const REVIEW_SEC = 48 * 3600;    // auto-close window after "work finished"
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
  const timeAgo = (d) => {
    const m = Math.floor(minutesAgo(d));
    if (m < 1) return t("now");
    if (m < 60) return t("ago_m", { n: num(m) });
    const h = Math.floor(m / 60);
    if (h < 24) return t("ago_h", { n: num(h) });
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
  function errMsg(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    let x;
    if (/Invalid login/i.test(m)) return t("e_login");
    if (/already registered|already exists/i.test(m)) return t("e_exists");
    if (/Password should be/i.test(m)) return t("e_pw");
    if (/offers_one_pending|duplicate key.*offer/i.test(m)) return t("e_dup_offer");
    if (/OFFER_EXPIRED/.test(m)) return t("e_expired");
    if ((x = m.match(/PRICE_TOO_LOW:(\d+)/))) return t("e_low", { n: money(x[1]) });
    if ((x = m.match(/PRICE_ABOVE_MARKET:(\d+)/))) return t("e_high", { n: money(x[1]) });
    if (/TECH_BALANCE/.test(m)) return t("e_tech_bal");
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

  // ---------------- in-app notifications (while the app is open, on any screen) ----------------
  // Push notifications cover the closed app; this banner covers the open one.
  let inbox = null;
  function stopInbox() { if (inbox) { sb.removeChannel(inbox.ch); inbox = null; } }
  function startInbox() {
    const p = S.profile;
    if (!p || !p.id || (inbox && inbox.id === p.id)) return;
    stopInbox();
    const isC = p.role === "customer", isT = p.role === "technician";
    if (!isC && !isT) return;
    const ch = sb.channel("inbox-" + p.id);
    // realtime doesn't send the previous row, so remember each request's last status to react only to real status changes
    const known = {};
    sb.from("requests").select("id,status").eq(isC ? "customer_id" : "technician_id", p.id).not("status", "in", "(done,cancelled)").limit(100)
      .then(({ data }) => (data || []).forEach((x) => { if (!(x.id in known)) known[x.id] = x.status; }));
    ch.on("postgres_changes", { event: "UPDATE", schema: "public", table: "requests", filter: (isC ? "customer_id=eq." : "technician_id=eq.") + p.id }, ({ new: n }) => {
      if (!n) return;
      const prev = known[n.id];
      known[n.id] = n.status;
      if (prev === n.status) return;
      const k = isC ? { on_the_way: "inb_on_the_way", working: "inb_working", review: "inb_review", done: "inb_done_c" }[n.status]
                    : { on_the_way: "inb_accepted", done: "inb_done_t", cancelled: "inb_cancelled" }[n.status];
      if (k) inAppNotify(t(k), jobName(n), (isC ? "#/req/" : "#/job/") + n.id, n.status === "review" ? "shieldok" : n.status === "on_the_way" ? "nav" : "bell");
    });
    if (isC) ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "offers" }, ({ new: o }) => {
      if (o && o.status === "pending") inAppNotify(t("inb_offer", { p: money(o.price) }), t("inb_offer_sub"), "#/req/" + o.request_id, "bell");
    });
    ch.on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, ({ new: m }) => {
      if (!m || m.sender_id === p.id || location.hash === "#/chat/" + m.request_id) return;
      inAppNotify(t("inb_msg"), String(m.body || "").slice(0, 90), "#/chat/" + m.request_id, "chat");
    });
    ch.subscribe();
    inbox = { id: p.id, ch };
  }
  function inAppNotify(title, body, url, icon = "bell") {
    let box = $("#inapp");
    if (!box) { box = document.createElement("div"); box.id = "inapp"; document.body.appendChild(box); }
    const el = document.createElement("button");
    el.className = "inapp";
    el.innerHTML = `<span class="inapp-ic">${ic(icon)}</span><span class="grow"><b>${esc(title)}</b><span class="muted small">${esc(body || "")}</span></span>${ic("chev", "sm rtl-flip")}`;
    el.onclick = () => { el.remove(); if (url) location.hash = url; };
    box.prepend(el);
    while (box.children.length > 3) box.lastChild.remove();
    requestAnimationFrame(() => el.classList.add("show"));
    try { beep(); if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) { /* ignore */ }
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 350); }, 7000);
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
      if (tm) tm.textContent = el.classList.contains("sec") ? fmtSec(left) : fmtClock(left);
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
  const techDot = (svc) => L.divIcon({
    html: `<div class="tech-dot">${ic(SERVICES[svc] || "tools")}</div>`, className: "", iconSize: [30, 30], iconAnchor: [15, 15],
  });
  // customer, while searching: map of available technicians around the job (blurred positions from the server)
  const NEAR_CACHE = {};
  async function nearbyTechs(reqId) {
    const c = NEAR_CACHE[reqId];
    if (c && Date.now() - c.at < 30000) return c.list;
    const { data, error } = await sb.rpc("nearby_techs", { p_request: reqId });
    const list = error ? (c ? c.list : []) : data || [];
    NEAR_CACHE[reqId] = { at: Date.now(), list };
    return list;
  }
  async function mountNearMap(r) {
    const el = $("#nearMap");
    if (!el) return;
    const home = [r.lat, r.lng];
    const map = makeMap(el, home, 14, { gmaps: () => gmPlace(home), dragging: true, scrollWheelZoom: false });
    S.maps.push(map);
    L.circle(home, { radius: RADIUS_KM * 1000, color: "#0B1526", weight: 1, opacity: 0.25, fillOpacity: 0.04, interactive: false }).addTo(map);
    L.marker(home, { icon: L.divIcon({ html: `<div class="map-radar"><span></span><span></span></div>`, className: "", iconSize: [140, 140], iconAnchor: [70, 70] }), interactive: false }).addTo(map);
    L.marker(home, { icon: pinIcon("home", "#0B1526"), zIndexOffset: 600 }).addTo(map);
    const list = await nearbyTechs(r.id);
    if (!$("#nearMap")) return;
    list.forEach((p) => L.marker([p.lat, p.lng], { icon: techDot(r.service) }).addTo(map));
    if (list.length) map.fitBounds(L.latLngBounds([home, ...list.map((p) => [p.lat, p.lng])]), { paddingTopLeft: [30, 60], paddingBottomRight: [30, 100], maxZoom: 15 });
    const near = list.length ? Math.min(...list.map((p) => Number(p.km))) : null;
    const chip = $("#nearChip");
    if (chip) chip.innerHTML = list.length
      ? `<b>${list.length === 1 ? t("near_1") : t("near_n", { n: num(list.length) })}</b><span class="muted xsmall">${t("near_closest", { d: fmtDist(Math.max(near, 0.2)) })}</span>`
      : `<b>${t("near_0")}</b><span class="muted xsmall">${t("near_0_sub")}</span>`;
  }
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
  async function loadProfile() {
    const { data, error } = await sb.rpc("my_profile");
    if (error) throw error;
    if (!data || !data.id) throw new Error(t("e_activate"));
    S.profile = data;
  }
  async function loadSettings() {
    const [{ data: j }, { data: s }] = await Promise.all([
      sb.from("job_types").select("*").order("sort"),
      sb.from("settings").select("*").eq("id", 1).single(),
    ]);
    S.jobTypes = j || [];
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
  const jobName = (r) => jtName(jobType(r.job_type_id)) || svcName(r.service);
  const checklist = (j) => (j ? (LANG === "en" && (j.checklist_en || []).length ? j.checklist_en : j.checklist_ar) || [] : []);
  const unitOf = (j) => (j && j.unit) || "job";
  const qtyText = (r) => {
    const u = unitOf(jobType(r.job_type_id));
    return u === "job" ? "" : `${num(Number(r.quantity))} ${t("u_" + u)}`;
  };
  const jtFactors = (j) => (j && Array.isArray(j.factors) ? j.factors.filter((f) => f && f.k && Array.isArray(f.o)) : []);
  const optIdx = (f, answers) => { const i = Number((answers || {})[f.k]); return Number.isInteger(i) && i >= 0 && i < f.o.length ? i : 0; };
  const factorMult = (j, answers) => Math.min(3, Math.max(0.5, jtFactors(j).reduce((m, f) => m * Number(f.o[optIdx(f, answers)].m || 1), 1)));
  const isUrgent = (j, when) => j && j.kind === "repair" && when === "now";
  // Mirrors the server: unit price x quantity x description factors (+ urgency for repairs), never below the minimum charge
  const fairMarket = (j, qty, answers, when) => {
    const q = unitOf(j) === "job" ? 1 : qty;
    const base = Number(j.market_price) * q * factorMult(j, answers) * (isUrgent(j, when) ? 1 + Number(S.settings.urgent_pct || 10) / 100 : 1);
    return { market: Math.round(Math.max(base, Number(j.min_charge) || 0)), minApplied: base < (Number(j.min_charge) || 0) };
  };
  const fText = (o) => (LANG === "en" && o.en ? o.en : o.ar);
  const fQ = (f) => (LANG === "en" && f.q_en ? f.q_en : f.q_ar);
  const answersHtml = (r) => {
    const j = jobType(r.job_type_id), fs = jtFactors(j);
    if (!fs.length) return "";
    return `<div class="ans-list">${fs.map((f) => `<span class="ans"><span class="muted">${esc(fQ(f))}:</span> ${esc(fText(f.o[optIdx(f, r.answers)]))}</span>`).join("")}</div>`;
  };
  const appPrice = (market) => Math.round(market * (1 - S.settings.discount_pct / 100));
  const floorPrice = (ap) => Math.ceil(ap * S.settings.min_offer_pct / 100);
  const searchDeadline = (r) => new Date(r.search_started_at || r.created_at).getTime() + SEARCH_SEC * 1000;
  const offerDeadline = (o) => new Date(o.updated_at).getTime() + OFFER_SEC * 1000;
  const guaranteeEnd = (r) => r.done_at ? new Date(new Date(r.done_at).getTime() + GUARANTEE_DAYS * 864e5) : null;
  async function profilesMap(ids) {
    ids = [...new Set(ids.filter(Boolean))];
    if (!ids.length) return {};
    const { data } = await sb.from("profiles").select("id,role,status,full_name,rating_avg,rating_count,jobs_count,lat,lng,avatar_url,years_exp,area,services,bio,created_at").in("id", ids);
    const map = {};
    (data || []).forEach((p) => (map[p.id] = p));
    return map;
  }

  // ---------------- contacts (numbers stay private until the job is live) ----------------
  async function getContact(reqId, status) {
    if (!["on_the_way", "arrived", "working", "review"].includes(status)) return null;
    const { data } = await sb.rpc("get_contact", { p_request: reqId });
    return data || null;
  }
  const callBtn = (phone, label) => phone
    ? `<a class="btn dark small grow" href="tel:${esc(phone)}">${ic("phone", "sm")} ${label}</a>`
    : `<button class="btn dark small grow locked" disabled title="${t("phone_locked")}">${ic("shield", "sm")} ${label}</button>`;
  const PHONE_RX = /(\+?\s*2?0?\s*)?0?1[0-9]([\s.\-]*[0-9]){8,}|[0-9]([\s.\-]*[0-9]){9,}/;
  const hasPhone = (s) => PHONE_RX.test(String(s).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)));

  // ---------------- materials list (written by the technician) ----------------
  const MAT_UNITS = ["pc", "bag", "m", "m2", "m3", "l", "kg", "ton", "roll", "box", "can", "tin", "sheet"];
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
  function materialsCard(r, role) {
    const items = matList(r);
    const canEdit = role === "tech" && ["assigned", "on_the_way", "arrived", "working", "review"].includes(r.status);
    if (role === "customer" && !items.length) return `<div class="card mat-card empty-mat"><div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><h3>${t("mat_title")}</h3><div class="muted small">${t("mat_wait_cust")}</div></div></div></div>`;
    return `<div class="card mat-card">
      <div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><h3>${t("mat_title")}</h3><div class="muted small">${items.length ? (r.materials_at ? t("mat_updated", { t: timeAgo(r.materials_at) }) : "") : t("mat_empty_tech")}</div></div>
        ${canEdit ? `<button class="btn small light" id="matEdit" style="width:auto;margin:0">${ic(items.length ? "edit" : "plus", "xs")} ${t(items.length ? "mat_edit" : "mat_add")}</button>` : ""}</div>
      ${items.length ? `<div class="mat-rows">${items.map((m, i) => `<div class="mat-row"><span class="mat-n">${num(i + 1)}</span><div class="grow"><div>${esc(m.name)}</div>${m.note ? `<div class="muted xsmall">${esc(m.note)}</div>` : ""}</div><b class="mat-q">${num(fmtQty(m.qty))} <span class="muted">${matUnit(m.unit)}</span></b></div>`).join("")}</div>` : ""}
      ${role === "customer" && items.length ? `<div class="row mat-actions"><button class="btn small ok grow" id="matWa">${ic("wa", "sm")} ${t("mat_send_wa")}</button><button class="btn small light" id="matCopy" style="width:auto">${ic("copy", "sm")} ${t("copy")}</button></div>
        <div class="muted xsmall" style="margin-top:6px">${t("mat_cust_hint")}</div>` : ""}
    </div>`;
  }
  function bindMaterials(r) {
    if ($("#matWa")) $("#matWa").onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(matText(r))}`, "_blank");
    if ($("#matCopy")) $("#matCopy").onclick = async () => { try { await navigator.clipboard.writeText(matText(r)); toast(t("copied")); } catch (e) { /* ignore */ } };
    if ($("#matEdit")) $("#matEdit").onclick = () => openMaterialsEditor(r);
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
          <button class="me-del" aria-label="${t("delete")}">${ic("close", "xs")}</button>
        </div>
        <input class="me-note" placeholder="${t("mat_note_ph")}" value="${esc(m.note || "")}" maxlength="120" />
      </div>`;
    const collect = (m) => { rows = $$(".me-row", m).map((el) => ({ name: $(".me-name", el).value.trim(), qty: Number($(".me-qty", el).value) || 1, unit: $(".me-unit", el).value, note: $(".me-note", el).value.trim() })); };
    const paint = (m) => {
      $("#meRows", m).innerHTML = rows.map(rowHtml).join("");
      $$(".me-del", m).forEach((b) => (b.onclick = () => { collect(m); rows.splice(Number(b.closest(".me-row").dataset.i), 1); if (!rows.length) rows.push({ name: "", qty: 1, unit: "pc", note: "" }); paint(m); }));
    };
    openModal(`<h3>${t("mat_title")}</h3><div class="muted small">${t("mat_editor_sub")}</div>
      ${sugg.length ? `<div class="chips me-sugg">${sugg.map((x) => `<button class="chip" data-s="${esc(x)}">+ ${esc(x)}</button>`).join("")}</div>` : ""}
      ${(() => { const j = jobType(r.job_type_id); return j && Array.isArray(j.materials) && j.materials.length ? `<button class="btn small light me-calc" id="meCalc">${ic("list", "xs")} ${t("calc_fill", { q: unitOf(j) === "job" ? "" : `${num(fmtQty(r.quantity || 1))} ${t("u_" + unitOf(j))}` })}</button>` : ""; })()}
      <div id="meRows"></div>
      <button class="btn light small" id="meAdd">${ic("plus", "xs")} ${t("mat_add_row")}</button>
      <button class="btn" id="meSave">${t("mat_save")}</button>`, (m) => {
      paint(m);
      $$(".me-sugg .chip", m).forEach((c) => (c.onclick = () => {
        collect(m);
        const empty = rows.findIndex((x) => !x.name);
        if (empty >= 0) rows[empty].name = c.dataset.s; else rows.push({ name: c.dataset.s, qty: 1, unit: "pc", note: "" });
        paint(m);
      }));
      if ($("#meCalc", m)) $("#meCalc", m).onclick = () => {
        collect(m);
        const j = jobType(r.job_type_id);
        const calc = toEditorRows(calcMats([{ j, qty: unitOf(j) === "job" ? 1 : Number(r.quantity) || 1, ans: r.answers || {} }]));
        rows = rows.filter((x) => x.name);
        calc.forEach((c) => { if (!rows.find((x) => x.name === c.name)) rows.push(c); });
        paint(m); toast(t("calc_filled"));
      };
      $("#meAdd", m).onclick = () => { collect(m); rows.push({ name: "", qty: 1, unit: "pc", note: "" }); paint(m); const ins = $$(".me-name", m); ins[ins.length - 1].focus(); };
      $("#meSave", m).onclick = (e) => run(e.currentTarget, async () => {
        collect(m);
        const items = rows.filter((x) => x.name);
        const { error } = await sb.rpc("set_materials", { p_request: r.id, p_items: items });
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
    demolition: "trade|doityourself|hardware|building_materials",
  };
  const GMAPS_Q = {
    plumbing: ["أدوات صحية", "plumbing supplies"], electrical: ["أدوات كهربائية", "electrical supplies"], ac: ["قطع غيار تكييف", "AC spare parts"],
    carpentry: ["أخشاب وخردوات", "wood supplier"], aluminum: ["قطاعات ألوميتال", "aluminium profiles"], painting: ["محل دهانات", "paint store"],
    plastering: ["مواد بناء", "building materials"], tiling: ["معرض سيراميك", "tiles store"], gypsum: ["خامات جبس بورد", "gypsum board supplier"],
    insulation: ["مواد عزل", "waterproofing materials"], demolition: ["مواد بناء", "building materials"],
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
  function suppliersBlock(service, compact, loc, hint, waText) {
    const sups = (S.suppliers || []).filter((s) => (s.services || []).includes(service));
    const nm = (s) => esc(LANG === "en" && s.name_en ? s.name_en : s.name_ar);
    const note = (s) => esc(LANG === "en" && s.note_en ? s.note_en : s.note_ar);
    const supById = Object.fromEntries(sups.map((s) => [s.id, s]));
    let near = [];
    if (loc) {
      near = (S.branches || []).filter((b) => supById[b.supplier_id])
        .map((b) => ({ ...b, km: dKm(loc, [b.lat, b.lng]) }))
        .filter((b) => b.km <= SUP_RADIUS_KM).sort((x, y) => x.km - y.km);
      // one (closest) branch per supplier, then the rest
      const seen = new Set(), first = [], rest = [];
      near.forEach((b) => { if (!seen.has(b.supplier_id)) { seen.add(b.supplier_id); first.push(b); } else if (b.km <= 6) rest.push(b); });
      near = [...first, ...rest].slice(0, compact ? 3 : 5);
    }
    const hot = sups.filter((s) => s.phone && !near.find((b) => b.supplier_id === s.id));
    const g = GMAPS_Q[service] || ["مواد بناء", "building materials"];
    const gUrl = loc ? `https://www.google.com/maps/search/${encodeURIComponent(LANG === "en" ? g[1] : g[0])}/@${loc[0]},${loc[1]},15z` : "";
    return `<div class="card suppliers sup-block" data-svc="${service}" ${loc ? `data-lat="${loc[0]}" data-lng="${loc[1]}"` : ""}>
      <div class="row" style="margin-bottom:4px"><div class="li-ic sup-ic">${ic("store")}</div><div class="grow"><h3>${t("suppliers_near")}</h3><div class="muted small">${t("suppliers_near_sub")}</div></div></div>
      ${hint ? `<div class="sup-note">${ic("chat", "xs")}<span>${t(hint)}</span></div>` : ""}
      ${near.map((b) => { const s = supById[b.supplier_id]; return `
        <div class="sup">
          <div class="grow"><div class="row between"><b>${nm(s)}</b>${kmTag(b.km)}</div>
            <div class="muted small">${esc(LANG === "en" && b.name_en ? b.name_en : b.name_ar)} — ${esc(b.address)}</div>
            <div class="muted xsmall">${note(s)}</div></div>
          <div class="sup-actions">
            ${b.phone || s.phone ? `<a class="chip-btn" href="tel:${esc(b.phone || s.phone)}">${ic("phone", "xs")} ${t("sup_call")}</a>` : ""}
            ${s.whatsapp ? `<a class="chip-btn wa" target="_blank" rel="noopener" href="https://wa.me/${esc(s.whatsapp)}${waText ? "?text=" + encodeURIComponent(waText) : ""}">${ic("wa", "xs")} ${t("sup_wa")}</a>` : ""}
            <a class="chip-btn" target="_blank" rel="noopener" href="${dirUrl(b.lat, b.lng)}">${ic("nav", "xs")} ${t("sup_dir")}</a>
          </div>
        </div>`; }).join("")}
      ${loc ? `<div class="osm-slot"><div class="muted xsmall osm-loading">${ic("radar", "xs")} ${t("sup_searching")}</div></div>` : ""}
      ${loc ? `<a class="btn light small gmaps-btn" target="_blank" rel="noopener" href="${gUrl}">${ic("pin", "sm")} ${t("sup_gmaps", { q: LANG === "en" ? g[1] : g[0] })}</a>` : ""}
      ${hot.length ? `<div class="hot-h muted xsmall">${t("sup_hotlines")}</div><div class="hot-list">${hot.slice(0, 4).map((s) => `<a class="hot" href="tel:${esc(s.phone)}"><b>${nm(s)}</b><span dir="ltr">${esc(s.phone)}</span></a>`).join("")}</div>` : ""}
      <div class="muted xsmall" style="margin-top:10px">${ic("check", "xs")} ${t("sup_delivery_tip")}</div>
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
  const trackStepper = (status) => {
    const idx = JOB_FLOW.indexOf(FLOW_OF[status] || status);
    const n = JOB_FLOW.length - 1;
    return `<div class="track"><div class="bar" style="width:calc(${(Math.max(0, idx) / n) * 100}% - ${idx === n ? 24 : 0}px)"></div>
      ${t("flow").map((s, i) => `<div class="st ${i <= idx ? "on" : ""}"><div class="dot">${i <= idx ? ic("check") : ""}</div>${s}</div>`).join("")}
    </div>`;
  };

  // ---------------- layout ----------------
  function setNav() {
    startInbox();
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
    if (r === "technician") items = [["#/", "radar", "nav_requests"], ["#/myjobs", "chart", "nav_earn"], ["#/wallet", "wallet", "nav_wallet"], ["#/profile", "user", "nav_profile"]];
    if (r === "admin") items = [["#/admin/techs", "workers", "nav_techs"], ["#/admin/topups", "cash", "nav_topups"], ["#/admin/requests", "list", "nav_all"], ["#/admin/more", "more", "nav_more"]];
    const h = location.hash || "#/";
    const isOn = (href) => (href === "#/" ? h === "#/" || h === "" : h.startsWith(href));
    nav.innerHTML = items.map(([href, i, k]) => `<a href="${href}" class="${isOn(href) ? "on" : ""}">${ic(i)}${t(k)}</a>`).join("");
    nav.classList.remove("hidden");
    if (r === "technician") top.innerHTML = `<a href="#/wallet" class="top-pill">${ic("wallet", "sm")} ${money(S.profile.wallet_balance)}</a>`;
    else if (r === "customer" && Number(S.profile.credit) > 0) top.innerHTML = `<a href="#/profile" class="top-pill credit">${ic("gift", "sm")} ${money(S.profile.credit)}</a>`;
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
      if (!S.profile) await loadProfile();
      setNav();
      const role = S.profile.role;
      if (parts[0] === "profile") return viewProfile();
      if (parts[0] === "help") return viewHelp();
      if (parts[0] === "tech" && parts[1]) return viewTechProfile(parts[1]);
      if (parts[0] === "receipt" && parts[1]) return viewReceipt(parts[1]);
      if (parts[0] === "chat" && parts[1]) return viewChat(parts[1]);
      if (role === "customer") {
        if (parts[0] === "finish") return viewFinishStages(parts[1]);
        if (parts[0] === "pkg" && parts[1]) return viewPackage(parts[1]);
        if (parts[0] === "other") return viewOtherProblem();
        if (parts[0] === "project" && parts[1]) return viewPackage(null, parts[1]);
        if (parts[0] === "new" && parts[1]) return viewNewRequest(parts[1], parts[2] === "tech" ? parts[3] : null, parts[2] === "job" ? Number(parts[3]) : null, parts[2] === "job" ? Number(parts[4]) || null : null);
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
        if (parts[0] === "wallet") return viewWallet();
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
            ${i === 0 ? `<div class="ob-card c1">${svcIcon("plumbing", "li-ic")}<div><b>${t("offers_n", { n: num(3) })}</b><div class="cd-mini"><span></span></div></div></div>
                        <div class="ob-card c2">${ic("star", "sm")} ${num("4.9")}</div>` : ""}
            ${i === 1 ? `<div class="ob-price"><span class="strike">${money(250)}</span><b>${money(225)}</b><span class="save small">${t("you_save", { n: money(25) })}</span></div>` : ""}
            ${i === 2 ? `<div class="ob-route"><svg viewBox="0 0 200 120"><path d="M20 100 C 60 100, 70 30, 110 40 S 160 20, 180 20" fill="none" stroke="#0EA371" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 9"/><circle cx="180" cy="20" r="9" fill="#0B1526"/><circle cx="20" cy="100" r="9" fill="#0EA371"/></svg><div class="ob-card c3">${ic("shieldok", "sm")} ${t("guarantee")}</div></div>` : ""}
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
    let role = new URLSearchParams(location.search).get("pro") ? "technician" : "customer";
    let phone = "";
    const hero = (title, sub) => `<div class="auth-hero"><h1>${title}</h1><p>${sub}</p></div>`;

    const stepPhone = () => {
      render(`
        ${hero(t(role === "customer" ? "hero_c" : "hero_t"), t(role === "customer" ? "hero_c_sub" : "hero_t_sub"))}
        <div class="card auth-card">
          <h3>${t("your_phone")}</h3>
          <div class="muted small" style="margin-bottom:12px">${t("once_only")}</div>
          <div class="phone-field"><span>+20</span><input id="ph" type="tel" inputmode="numeric" placeholder="10 1234 5678" value="${esc(phone)}" autocomplete="tel" /></div>
          <button class="btn dark" id="go">${t("continue")}</button>
        </div>
        <div class="trust-row">${ic("shieldok", "sm")} ${t("verified")} • ${t("guarantee")}</div>
        <button class="btn link" id="switch">${t(role === "customer" ? "switch_to_t" : "switch_to_c")}</button>`);
      $("#switch").onclick = () => { role = role === "customer" ? "technician" : "customer"; stepPhone(); };
      const go = () => run($("#go"), async () => {
        phone = normPhone($("#ph").value);
        if (!/^01\d{9}$/.test(phone)) throw new Error(t("e_phone"));
        const { data: exists, error } = await sb.rpc("phone_exists", { p_phone: phone });
        if (error) throw error;
        exists ? stepLogin() : stepRegister();
      });
      $("#go").onclick = go;
      $("#ph").onkeydown = (e) => { if (e.key === "Enter") go(); };
    };

    const stepLogin = () => {
      render(`
        ${hero(t("welcome_back"), `<span style="direction:ltr;display:inline-block">${esc(phone)}</span>`)}
        <div class="card auth-card">
          <button class="back" id="back">${ic("back", "sm rtl-flip")} ${t("change_phone")}</button>
          <label>${t("password")}</label>
          <input id="pw" type="password" autocomplete="current-password" />
          <button class="btn dark" id="go">${t("login")}</button>
        </div>`);
      $("#pw").focus();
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
          <label>${t("your_name")}</label><input id="nm" autocomplete="name" />
          <label>${t("make_pw")}</label><input id="pw" type="password" autocomplete="new-password" />
          ${role === "customer" ? `<label>${t("ref_code_ph")}</label><input id="ref" value="${esc(ref)}" style="text-transform:uppercase;direction:ltr" maxlength="10"/>` : ""}
          <button class="btn dark" id="go">${t(role === "customer" ? "lets_go" : "next")}</button>
          <div class="muted small center" style="margin-top:10px">${t("terms_agree")} <a href="terms.html" target="_blank">${t("terms_link")}</a></div>
        </div>`);
      $("#nm").focus();
      $("#back").onclick = stepPhone;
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
        localStorage.removeItem("ref");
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
        <a class="btn light" href="#/tech/${p.id}">${ic("user", "sm")} ${t("view_profile")}</a>
        <div class="card" id="svcs"><h3>${t("my_svcs")}</h3><div class="muted small">${t("my_svcs_sub")}</div>
          ${p.status === "approved" ? `<div class="sup-note">${ic("alert", "xs")}<span>${t("trade_review_note")}</span></div>` : ""}
          ${GROUPS.map(([g, list]) => `<div class="grp-h">${t(g)}</div><div class="tiles">${list.map((k) => `<div class="tile pick ${(p.services || [])[0] === k ? "on" : ""}" data-s="${k}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></div>`).join("")}</div>`).join("")}
          <button class="btn" id="saveSvcs">${t("save")}</button></div>` : ""}
      ${isC ? `
        <div class="card credit-card">
          <div class="row between"><div><div class="muted small" style="color:#AEB7C6">${t("credit")}</div><div class="price" style="color:#fff;font-size:28px">${money(p.credit)}</div></div><div class="gift-ic">${ic("gift")}</div></div>
          <div class="row" style="margin-top:12px"><input id="promo" class="grow" placeholder="${t("promo_ph")}" style="text-transform:uppercase;direction:ltr"/><button class="btn small light" id="apply" style="margin:0;width:auto">${t("apply")}</button></div>
        </div>
        <div class="card invite">
          <div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("share")}</div><div class="grow"><h3>${t("invite")}</h3><div class="muted small">${t("invite_sub", { n: money(reward) })}</div></div></div>
          <div class="code-box"><span class="muted small">${t("your_code")}</span><b dir="ltr">${esc(p.referral_code || "")}</b><button class="chip-btn" id="cpy">${ic("doc", "xs")} ${t("copy")}</button></div>
          <button class="btn" id="shr">${ic("share", "sm")} ${t("share")}</button>
        </div>
        <h2>${t("my_addresses")}</h2><div id="addrs"><div class="loading"><div class="spinner"></div></div></div>
        <div class="card"><label class="switch slim" style="margin:0"><span class="grow"><b>${t("mode_pro")}</b><div class="muted small">${t("mode_pro_sub")}</div></span><span class="toggle sm"><input type="checkbox" id="proSw" ${proMode() ? "checked" : ""}/><i></i></span></label></div>` : ""}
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
      <div class="card flat row">${ic("shield")}<div class="muted small">${t("privacy")}</div></div>
      <button class="btn ghost" id="out">${ic("logout", "sm")} ${t("logout")}</button>`);
    $$("#lng button").forEach((b) => (b.onclick = () => setLang(b.dataset.l)));
    if ($("#proSw")) $("#proSw").onchange = (e) => { setMode(e.target.checked); toast(t(e.target.checked ? "mode_pro_on" : "mode_simple_on")); };
    if ($("#saveSvcs")) {
      $$("#svcs .tile.pick").forEach((b) => (b.onclick = () => $$("#svcs .tile.pick").forEach((x) => x.classList.toggle("on", x === b))));
      $("#saveSvcs").onclick = (e) => run(e.currentTarget, async () => {
        const services = $$("#svcs .tile.pick.on").map((b) => b.dataset.s).slice(0, 1);
        if (!services.length) throw new Error(t("e_trade"));
        if (services[0] === (p.services || [])[0]) return toast(t("saved"));
        if (p.status === "approved" && !(await confirmBox(t("trade_change_q"), t("trade_review_note"), t("trade_change_ok")))) return;
        const { error } = await sb.from("profiles").update({ services }).eq("id", p.id);
        if (error) throw error;
        await loadProfile();
        toast(t("saved")); router();
      });
      if (location.hash.endsWith("/svcs")) setTimeout(() => $("#svcs").scrollIntoView({ block: "start", behavior: "smooth" }), 200);
    }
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
      stopBroadcast(); stopSharing(); await sb.auth.signOut();
    };
    if (!isC) return;
    const inviteText = t("invite_msg", { c: p.referral_code, n: money(reward), u: `${APP_URL}?ref=${p.referral_code}` });
    $("#cpy").onclick = async () => { try { await navigator.clipboard.writeText(p.referral_code); toast(t("copied")); } catch (e) { /* ignore */ } };
    $("#shr").onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: "inwork", text: inviteText }); } catch (e) { /* cancelled */ } }
      else window.open(`https://wa.me/?text=${encodeURIComponent(inviteText)}`, "_blank");
    };
    $("#apply").onclick = (e) => run(e.currentTarget, async () => {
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
  // ======================= SIMPLE ENTRY: problems in plain words + ready packages =======================
  // Each problem maps, behind the scenes, to one catalog item (matched by its English name).
  const SYMPTOMS = [
    ["leak", "drop", "plumbing", "Find and fix a water leak"], ["clog", "drop", "plumbing", "Unblock a sink or drain"],
    ["tap", "drop", "plumbing", "Replace a tap or mixer"], ["toilet", "drop", "plumbing", "Fix a toilet cistern"],
    ["power", "bolt", "electrical", "Find an electrical fault"], ["socket", "bolt", "electrical", "Replace a switch or socket"],
    ["acwarm", "snow", "ac", "AC not cooling (inspection)"], ["acclean", "snow", "ac", "AC service & cleaning"],
    ["damp", "roller", "painting", "Damp treatment & repaint"], ["crack", "roller", "painting", "Crack repair & repaint"],
    ["tiles", "grid", "tiling", "Replace damaged tiles"], ["door", "saw", "carpentry", "Fix a door or change a lock"],
    ["window", "window", "aluminum", "Fix a window or rollers"], ["roof", "umbrella", "insulation", "Roof leak treatment"],
    ["acdrip", "snow", "ac", "AC water leak"], ["light", "bolt", "electrical", "Install a light or chandelier"],
    ["heater", "drop", "plumbing", "Water heater installation"], ["gyps", "ceiling", "gypsum", "Repair a crack or hole in gypsum"],
  ];
  // Two modes for customers: simple (default, plain words) and pro (engineers & contractors: every catalog item)
  const proMode = () => { try { return localStorage.getItem("mode") === "pro"; } catch (e) { return false; } };
  const setMode = (pro) => { try { localStorage.setItem("mode", pro ? "pro" : "simple"); } catch (e) { /* ignore */ } };
  const jobByEn = (en) => (S.jobTypes || []).find((j) => j.active && j.name_en === en);

  const PKGS = {
    full: { ic: "trowel", inputs: ["area", "rooms", "baths", "height", "floor", "gypsum"] },
    semi: { ic: "bolt", inputs: ["area", "rooms", "baths", "height"] },
    bath: { ic: "drop", inputs: ["barea", "old"] },
    kitchen: { ic: "grid", inputs: ["karea", "cab", "old"] },
    paint: { ic: "roller", inputs: ["area", "baths", "height", "wall"] },
    floors: { ic: "grid", inputs: ["farea", "floor2", "old"] },
  };
  const PKG_DEF = { area: 120, rooms: 3, baths: 2, height: 3, floor: "ceramic", gypsum: 1, barea: 5, old: 1, karea: 10, cab: 4, wall: 0, farea: 40, floor2: "ceramic" };

  // Bill of quantities for a package: [stage, catalog English name, quantity, answers]
  function planLines(kind, v) {
    const A = +v.area || 0, R = +v.rooms || 0, B = +v.baths || 0, K = 1, H = +v.height || 3;
    const wet = Math.min(A * 0.4, B * 5 + K * 10), dry = Math.max(0, A - wet);
    const walls = A * 0.9 * H, bathTiles = B * 22, kitTiles = K * 8;
    const paintArea = Math.max(0, walls - bathTiles - kitTiles) + A;
    const points = Math.round(A * 0.45), acs = R + 1, windows = R + K + B + 2, doors = R + B + 1;
    const L = [];
    const add = (st, en, q, ans) => { q = Math.round(q * 10) / 10; if (q > 0) L.push([st, en, q, ans || {}]); };
    if (kind === "full" || kind === "semi") {
      add(2, "Electrical point rough-in (switch, socket, light)", points); add(2, "High-load point (AC or heater)", acs + B + K);
      add(2, "Phone, TV & internet points", R + 2); add(2, "Distribution board & circuits", 1); add(2, "Earthing rod", 1);
      add(3, "Full bathroom rough-in (supply & drain)", B); add(3, "Kitchen rough-in (supply & drain)", K); add(3, "Water network pressure test", 1);
      add(4, "Bathroom & kitchen waterproofing", wet); add(5, "Split AC rough-in (copper, drain, power)", acs);
      add(6, "Spatter dash coat", walls + A); add(6, "Plaster guides (dots & screeds)", walls);
      add(7, "Interior wall plaster", walls); add(7, "Ceiling plaster", A);
    }
    if (kind === "full") {
      const gy = +v.gypsum === 1, fl = v.floor;
      if (gy) { add(8, "Gypsum board false ceiling", A * 0.6); add(8, "Light cove", A * 0.3); }
      if (fl === "parquet") add(9, "Floor screed / levelling", dry);
      if (fl === "porcelain") add(9, "Porcelain tiling", dry); else if (fl === "ceramic") add(9, "Ceramic floor tiling", dry);
      add(9, "Ceramic floor tiling", wet); add(9, "Bathroom / kitchen wall tiles", bathTiles + kitTiles);
      if (fl !== "parquet") add(9, "Skirting", dry * 0.9);
      add(9, "Marble stairs & sills", windows);
      add(10, "Sealer, putty & sanding", Math.max(0, paintArea - A), { PSURF: 0 }); add(10, "Sealer, putty & sanding", A, { PSURF: 1 });
      add(11, "Wooden door installation", doors); add(11, "Aluminium window installation", windows); add(11, "Kitchen installation", 4);
      if (fl === "parquet") add(11, "Parquet / HDF installation", dry);
      add(12, "Switches & sockets fitting", points); if (gy) add(12, "Spotlights fitting", A * 0.15);
      add(12, "Full bathroom suite fitting", B); add(12, "Kitchen sink & mixer fitting", K); add(12, "Water heater installation", B);
      add(13, "Emulsion paint (final coats)", paintArea); add(14, "Post-finishing cleaning", A);
    }
    if (kind === "bath") {
      const a = +v.barea || 5, wt = Math.max(0, 4 * Math.sqrt(a) * 2.5 - 1.6);
      if (+v.old === 1) { add(1, "Tile & floor removal", a + wt); add(1, "Debris removal (per load)", 1); }
      add(1, "Chasing for cables & pipes", 8); add(2, "Electrical point rough-in (switch, socket, light)", 3); add(2, "High-load point (AC or heater)", 1);
      add(3, "Full bathroom rough-in (supply & drain)", 1); add(4, "Bathroom & kitchen waterproofing", a);
      add(9, "Bathroom / kitchen wall tiles", wt); add(9, "Ceramic floor tiling", a);
      add(12, "Full bathroom suite fitting", 1); add(12, "Water heater installation", 1); add(14, "Post-finishing cleaning", a);
    }
    if (kind === "kitchen") {
      const a = +v.karea || 10, cab = +v.cab || 4, back = cab * 0.7;
      const rest = Math.max(0, 4 * Math.sqrt(a) * 3 - back) + a;
      if (+v.old === 1) { add(1, "Tile & floor removal", a + back); add(1, "Debris removal (per load)", 1); }
      add(2, "Electrical point rough-in (switch, socket, light)", 6); add(2, "High-load point (AC or heater)", 2);
      add(3, "Kitchen rough-in (supply & drain)", 1); add(9, "Bathroom / kitchen wall tiles", back); add(9, "Ceramic floor tiling", a);
      add(10, "Sealer, putty & sanding", Math.max(0, rest - a), { PSURF: 0 }); add(10, "Sealer, putty & sanding", a, { PSURF: 1 }); add(11, "Kitchen installation", cab); add(12, "Kitchen sink & mixer fitting", 1);
      add(13, "Emulsion paint (final coats)", rest); add(14, "Post-finishing cleaning", a);
    }
    if (kind === "paint") {
      const w = +v.wall || 0;
      add(10, "Sealer, putty & sanding", Math.max(0, paintArea - A), { PSURF: 0, WALL: w }); add(10, "Sealer, putty & sanding", A, { PSURF: 1, WALL: w });
      if (w > 0) add(10, "Crack repair & repaint", A * (w === 1 ? 0.1 : 0.25));
      add(13, "Emulsion paint (final coats)", paintArea);
    }
    if (kind === "floors") {
      const a = +v.farea || 40, fl = v.floor2;
      if (+v.old === 1) { add(1, "Tile & floor removal", a); add(1, "Debris removal (per load)", Math.max(1, Math.ceil(a / 60))); }
      if (fl === "parquet") { add(9, "Floor screed / levelling", a); add(11, "Parquet / HDF installation", a); }
      else { add(9, fl === "porcelain" ? "Porcelain tiling" : "Ceramic floor tiling", a); add(9, "Skirting", a * 0.9); }
      add(14, "Post-finishing cleaning", a);
    }
    // merge duplicates (same item and answers)
    const out = [];
    L.forEach(([st, en, q, ans]) => {
      const j = jobByEn(en);
      if (!j) return;
      const ex = out.find((x) => x.j.id === j.id && JSON.stringify(x.ans) === JSON.stringify(ans));
      if (ex) ex.qty = Math.round((ex.qty + q) * 10) / 10; else out.push({ st, j, qty: unitOf(j) === "job" || unitOf(j) === "unit" || unitOf(j) === "point" ? Math.ceil(q) : q, ans });
    });
    out.forEach((x) => { if (["unit", "point", "job"].includes(unitOf(x.j))) x.qty = Math.ceil(x.qty); });
    return out.sort((a, b) => a.st - b.st);
  }
  // Protection while painting: one wide tape roll per window opening, cardboard over the floor (rates sheet items 16–17)
  function planExtras(kind, v) {
    if (!["full", "kitchen", "paint"].includes(kind)) return [];
    const A = kind === "kitchen" ? +v.karea || 10 : +v.area || 0;
    const openings = kind === "kitchen" ? 1 : kind === "full" ? (+v.rooms || 0) + 1 + (+v.baths || 0) + 2 : Math.max(1, Math.round(A / 20));
    return [{ j: { materials: [
      { ar: "بكرة تيب عريضة (تغطية برور الشبابيك)", en: "Wide tape roll (window frames)", per: 1, u: "roll" },
      { ar: "لفة كرتون 55 كجم (حماية الأرضيات)", en: "55 kg cardboard roll (floor protection)", per: 0.018 * A / Math.max(1, openings), u: "roll" },
    ] }, qty: openings }];
  }

  // ---------- quantity calculator: materials from the catalog's consumption rates ----------
  const MAT_ROUND_UP = ["pc", "bag", "can", "roll", "box"];
  // Rounding rules (from the approved rates sheet): cement → next whole bag; sand → fraction ≤0.2 down,
  // 0.3–0.5 → .5, above .5 → next whole m³ (minimum 0.5 m³); everything else → next whole pack.
  const roundSand = (x) => { const w = Math.floor(x + 1e-9), f = x - w; const r = f < 0.25 ? w : f <= 0.5 ? w + 0.5 : w + 1; return Math.max(0.5, r); };
  function calcMats(lines) {
    const acc = {};
    lines.forEach(({ j, qty, ans }) => (Array.isArray(j.materials) ? j.materials : []).forEach((m) => {
      let per = Number(m.per) || 0;
      if (m.by && Array.isArray(m.by.v)) { const i = Number((ans || {})[m.by.k]); per = Number(m.by.v[Number.isInteger(i) && i >= 0 && i < m.by.v.length ? i : 0]); }
      const add = m.fixed ? Number(m.fixed) : per * Number(qty);
      const key = m.ar + "|" + m.u;
      if (!acc[key]) acc[key] = { ...m, qty: 0 };
      acc[key].qty += add;
    }));
    return Object.values(acc).filter((m) => m.qty > 0).map((m) => {
      let q = m.qty;
      if (m.u === "m3") q = roundSand(q);
      else if (MAT_ROUND_UP.includes(m.u) || m.u === "tin" || m.u === "sheet") q = Math.ceil(q - 1e-9);
      else q = q >= 10 ? Math.ceil(q - 1e-9) : Math.ceil(q * 10 - 1e-9) / 10;
      const packs = m.pk ? Math.ceil(m.qty / m.pk - 1e-9) : null;
      return { ...m, qty: q, packs };
    });
  }
  const matName = (m) => (LANG === "en" ? m.en : m.ar);
  const packTxt = (m) => (m.packs ? `≈ ${num(m.packs)} ${LANG === "en" ? m.pk_en : m.pk_ar}` : "");
  function matsTable(mats) {
    if (!mats.length) return `<div class="muted small">${t("calc_none")}</div>`;
    return `<div class="mat-rows calc">${mats.map((m, i) => `<div class="mat-row"><span class="mat-n">${num(i + 1)}</span>
      <div class="grow"><div>${esc(matName(m))}</div>${m.packs ? `<div class="muted xsmall">${esc(packTxt(m))}</div>` : ""}</div>
      <b class="mat-q">${num(fmtQty(m.qty))} <span class="muted">${matUnit(m.u)}</span></b></div>`).join("")}</div>`;
  }
  const matsWaText = (mats) => `${t("mat_wa_hi")}\n` + mats.map((m, i) => `${i + 1}- ${matName(m)}: ${fmtQty(m.qty)} ${matUnit(m.u)}${m.packs ? ` (${packTxt(m)})` : ""}`).join("\n") + `\n\n${t("mat_wa_foot")}`;
  const toEditorRows = (mats) => mats.map((m) => ({ name: matName(m), qty: m.qty, unit: m.u, note: m.packs ? packTxt(m) : "" }));

  // ---------- package screen: inputs → plan (bill of quantities, labour range, materials) ----------
  async function viewPackage(kind, projectId) {
    let v = { ...PKG_DEF }, project = null;
    if (projectId) {
      const { data } = await sb.from("projects").select("*").eq("id", projectId).maybeSingle();
      if (!data) { location.hash = "#/"; return; }
      project = data; kind = data.kind; v = { ...PKG_DEF, ...(data.inputs || {}) };
    }
    const P = PKGS[kind];
    if (!P) { location.hash = "#/"; return; }
    const stepper = (k, min, max, step, unit) => `<div class="pk-field"><label>${t("pk_" + k)}</label>
      <div class="stepper"><button data-k="${k}" data-d="-${step}">−</button><input data-k="${k}" type="number" inputmode="decimal" min="${min}" max="${max}" value="${v[k]}"/><span class="muted small">${unit || ""}</span><button data-k="${k}" data-d="${step}">+</button></div></div>`;
    const seg = (k, opts) => `<div class="pk-field"><label>${t("pk_" + k)}</label><div class="seg wrap" data-k="${k}">${opts.map(([val, lbl]) => `<button data-v="${val}" class="${String(v[k]) === String(val) ? "on" : ""}">${lbl}</button>`).join("")}</div></div>`;
    const FIELDS = {
      area: () => stepper("area", 30, 1000, 10, t("u_m2")), rooms: () => stepper("rooms", 1, 10, 1), baths: () => stepper("baths", 1, 6, 1),
      height: () => stepper("height", 2.5, 5, 0.1, t("u_m")), barea: () => stepper("barea", 2, 20, 0.5, t("u_m2")), karea: () => stepper("karea", 4, 40, 1, t("u_m2")),
      cab: () => stepper("cab", 1, 15, 0.5, t("u_m")), farea: () => stepper("farea", 5, 500, 5, t("u_m2")),
      floor: () => seg("floor", [["ceramic", t("pk_ceramic")], ["porcelain", t("pk_porcelain")], ["parquet", t("pk_parquet")]]),
      floor2: () => seg("floor2", [["ceramic", t("pk_ceramic")], ["porcelain", t("pk_porcelain")], ["parquet", t("pk_parquet")]]),
      gypsum: () => seg("gypsum", [[1, t("yes")], [0, t("no")]]), old: () => seg("old", [[1, t("pk_old_yes")], [0, t("pk_old_no")]]),
      wall: () => seg("wall", [[0, t("pk_wall0")], [1, t("pk_wall1")], [2, t("pk_wall2")]]),
    };
    render(`
      <div class="row" style="margin-bottom:6px">${backBtn("#/")}<div class="grow"><h1 style="margin:0">${t("pkg_" + kind)}</h1><div class="muted small">${t("pkg_" + kind + "_sub")}</div></div></div>
      <div class="card pk-inputs"><h3>${t("pk_tell")}</h3>${P.inputs.map((k) => FIELDS[k]()).join("")}</div>
      <div id="plan"></div>`);
    const draw = () => {
      const lines = planLines(kind, v);
      let lo = 0, hi = 0;
      lines.forEach((x) => { const mk = fairMarket(x.j, x.qty, x.ans, "today").market; x.hi = mk; x.lo = floorPrice(appPrice(mk)); lo += x.lo; hi += x.hi; });
      const mats = calcMats([...lines, ...planExtras(kind, v)]);
      const stages = [...new Set(lines.map((x) => x.st))];
      $("#plan").innerHTML = `
        <div class="card plan-sum">
          <div class="muted small">${t("plan_labour")}</div>
          <div class="price-lg">${money(Math.round(lo / 50) * 50)} – ${money(Math.round(hi / 50) * 50)}</div>
          <div class="muted xsmall">${t("plan_labour_note", { n: num(lines.length) })}</div>
          ${project ? "" : `<button class="btn" id="saveP">${ic("check", "sm")} ${t("plan_save")}</button>`}
        </div>
        <h2>${t("plan_steps")}</h2>
        ${stages.map((st) => `<div class="card plan-stage"><div class="row"><span class="st-n">${num(st)}</span><b class="grow">${t("st_" + st)}</b></div>
          ${lines.filter((x) => x.st === st).map((x) => `<div class="plan-line">
            <div class="grow"><div>${esc(jtName(x.j))}${x.ans.PSURF != null ? ` <span class="muted small">(${t(x.ans.PSURF ? "pk_ceil" : "pk_walls")})</span>` : ""}</div><div class="muted xsmall">${num(fmtQty(x.qty))} ${t("u_" + unitOf(x.j))} • ${money(x.lo)} – ${money(x.hi)}</div></div>
            <a class="btn small light" style="width:auto;margin:0" href="#/new/${x.j.service}/job/${x.j.id}/${x.qty}">${t("plan_order")}</a></div>`).join("")}</div>`).join("")}
        <details class="card plan-mats" open><summary><div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><h3>${t("calc_title")}</h3><div class="muted small">${t("calc_sub")}</div></div></div></summary>
          ${matsTable(mats)}
          ${mats.length ? `<div class="row mat-actions"><button class="btn small ok grow" id="pWa">${ic("wa", "sm")} ${t("mat_send_wa")}</button><button class="btn small light" id="pCopy" style="width:auto">${ic("copy", "sm")} ${t("copy")}</button></div>` : ""}
          <div class="muted xsmall" style="margin-top:8px">${t("calc_note")}</div>
        </details>`;
      if ($("#pWa")) $("#pWa").onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(matsWaText(mats))}`, "_blank");
      if ($("#pCopy")) $("#pCopy").onclick = async () => { try { await navigator.clipboard.writeText(matsWaText(mats)); toast(t("copied")); } catch (e) { /* ignore */ } };
      if ($("#saveP")) $("#saveP").onclick = (e) => run(e.currentTarget, async () => {
        const inputs = {}; P.inputs.forEach((k) => (inputs[k] = v[k]));
        const { data, error } = await sb.from("projects").insert({ kind, title: t("pkg_" + kind), inputs }).select("id").single();
        if (error) throw error;
        toast(t("plan_saved")); location.hash = "#/project/" + data.id;
      });
    };
    const save = project ? debounce(async () => { const inputs = {}; P.inputs.forEach((k) => (inputs[k] = v[k])); await sb.from("projects").update({ inputs }).eq("id", project.id); }, 800) : () => {};
    $$(".pk-inputs .stepper button").forEach((b) => (b.onclick = () => {
      const inp = $(`.pk-inputs input[data-k="${b.dataset.k}"]`);
      const nv = Math.min(Number(inp.max), Math.max(Number(inp.min), Math.round((Number(inp.value) + Number(b.dataset.d)) * 10) / 10));
      inp.value = nv; v[b.dataset.k] = nv; draw(); save();
    }));
    $$(".pk-inputs input").forEach((inp) => (inp.oninput = () => { const n = Number(inp.value); if (n >= Number(inp.min) && n <= Number(inp.max)) { v[inp.dataset.k] = n; draw(); save(); } }));
    $$(".pk-inputs .seg").forEach((g) => $$("button", g).forEach((b) => (b.onclick = () => {
      v[g.dataset.k] = isNaN(Number(b.dataset.v)) ? b.dataset.v : Number(b.dataset.v);
      $$("button", g).forEach((x) => x.classList.toggle("on", x === b)); draw(); save();
    })));
    draw();
  }
  function debounce(fn, ms) { let tm = null; return (...a) => { clearTimeout(tm); tm = setTimeout(() => fn(...a), ms); }; }

  function viewOtherProblem() {
    render(`
      <div class="row" style="margin-bottom:6px">${backBtn("#/")}<div class="grow"><h1 style="margin:0">${t("sym_other")}</h1><div class="muted small">${t("other_sub")}</div></div></div>
      <div class="sym-grid" style="margin-top:12px">
        ${Object.keys(SERVICES).map((k) => { const j = (S.jobTypes || []).find((x) => x.active && x.service === k && x.kind !== "finish" && x.name_en === "Something else (inspection)"); return j ? `<a class="sym" data-j="${j.id}" data-s="${k}" href="#/new/${k}/job/${j.id}"><span class="sym-ic">${ic(SERVICES[k])}</span><span>${t("other_" + k)}</span></a>` : ""; }).join("")}
      </div>
      <div class="guide small" style="margin-top:14px">${ic("shieldok", "xs")} ${t("other_note")}</div>`);
    $$(".sym").forEach((a) => (a.onclick = () => { S.simple = { jobId: Number(a.dataset.j), title: t("other_" + a.dataset.s) }; }));
  }

  async function homeProjects() {
    const box = $("#myProjects");
    if (!box) return;
    const { data } = await sb.from("projects").select("id,kind,inputs,created_at").order("created_at", { ascending: false }).limit(5);
    if (!data || !data.length || !$("#myProjects")) return;
    box.innerHTML = `<div class="grp-h">${t("my_plans")}</div>` + data.map((p) => `<a class="active-card" href="#/project/${p.id}">
      <div class="li-ic mat-ic">${ic(PKGS[p.kind] ? PKGS[p.kind].ic : "list")}</div>
      <div class="grow"><b>${t("pkg_" + p.kind)}</b><div class="muted small">${p.inputs && (p.inputs.area || p.inputs.farea || p.inputs.barea || p.inputs.karea) ? num(p.inputs.area || p.inputs.farea || p.inputs.barea || p.inputs.karea) + " " + t("u_m2") + " • " : ""}${timeAgo(p.created_at)}</div></div>
      ${ic("chev", "rtl-flip")}</a>`).join("");
  }

  async function viewCustomerHome() {
    render(`
      <div id="hmap" class="map-full"></div>
      <div class="sheet floating home-sheet">
        <div class="grab"></div>
        <h3 style="font-size:19px">${t("need_what", { n: firstName(S.profile.full_name) })}</h3>
        <div id="active"></div>
        <div class="grp-h">${t("home_problem")}</div>
        <div class="sym-grid" id="syms">
          ${SYMPTOMS.map(([k, icn, svc, en], i) => { const j = jobByEn(en); return j ? `<a class="sym ${i >= 8 ? "more hidden" : ""}" data-k="${k}" data-j="${j.id}" href="#/new/${svc}/job/${j.id}"><span class="sym-ic">${ic(icn)}</span><span>${t("sym_" + k)}</span></a>` : ""; }).join("")}
        </div>
        <button class="btn link small" id="symMore">${t("sym_more", { n: num(SYMPTOMS.length) })}</button>
        <a class="sym other-sym" href="#/other"><span class="sym-ic">${ic("search")}</span><span>${t("sym_other")}</span>${ic("chev", "sm rtl-flip")}</a>
        <div class="grp-h">${t("home_pkgs")}</div>
        <div class="pkg-grid">
          ${Object.keys(PKGS).map((k) => `<a class="pkg" href="#/pkg/${k}"><span class="pkg-ic">${ic(PKGS[k].ic)}</span><b>${t("pkg_" + k)}</b><span class="muted xsmall">${t("pkg_" + k + "_sub")}</span></a>`).join("")}
        </div>
        <div id="myProjects"></div>
        ${proMode() ? `
        <div class="grp-h">${t("home_all")}</div>
        <div class="tiles c4">
          ${Object.keys(SERVICES).map((k) => `<a class="tile" href="#/new/${k}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></a>`).join("")}
        </div>
        <a class="finish-card" href="#/finish">
          <div class="fc-steps">${[1, 2, 3].map((n) => `<i>${num(n)}</i>`).join("")}</div>
          <div class="grow"><b>${t("finish_title")}</b><div class="muted small">${t("finish_pro_sub", { n: num(STAGES.length) })}</div></div>
          ${ic("chev", "rtl-flip")}
        </a>` : ""}
        <button class="mode-link" id="modeLink">${ic(proMode() ? "user" : "tools", "xs")} ${t(proMode() ? "mode_to_simple" : "mode_to_pro")}</button>
        <div class="home-trust">
          <span>${ic("check", "xs")} ${t("below_market")}</span>
          <span>${ic("shieldok", "xs")} ${t("guarantee")}</span>
        </div>
      </div>`, true);
    $("#modeLink").onclick = () => { setMode(!proMode()); toast(t(proMode() ? "mode_pro_on" : "mode_simple_on")); router(); };
    $("#symMore").onclick = () => { $$("#syms .sym.more").forEach((x) => x.classList.remove("hidden")); $("#symMore").remove(); };
    $$("#syms .sym").forEach((a) => (a.onclick = () => { S.simple = { jobId: Number(a.dataset.j), title: t("sym_" + a.dataset.k) }; }));
    homeProjects().catch(console.error);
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
      $("#list").innerHTML = (data || []).length ? data.map((r) => `
        <a class="card click list-item" href="#/req/${r.id}">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow">
            <div class="row between"><b>${esc(jobName(r))}</b>${badge(r.status)}</div>
            <div class="row between"><span class="muted small">${timeAgo(r.created_at)}${qtyText(r) ? " • " + qtyText(r) : ""}</span><b>${money(r.final_price || r.offered_price)}</b></div>
          </div>
        </a>`).join("") : `<div class="empty">${ic("list")}<div>${t("no_requests")}</div><a class="btn" href="#/">${t("order_tech")}</a></div>`;
    };
    await draw();
    listen("myreq", "requests", `customer_id=eq.${S.profile.id}`, () => draw().catch(console.error));
  }

  // -------- finishing, stage by stage --------
  function viewFinishStages(open) {
    const active = (S.jobTypes || []).filter((j) => j.active && j.kind === "finish");
    const openN = Number(open) || null;
    render(`
      <div class="row" style="margin-bottom:6px">${backBtn("#/")}<h1 class="grow" style="margin:0">${t("finish_title")}</h1></div>
      <p class="muted small" style="margin-top:4px">${t("finish_intro")}</p>
      <div class="stages">
        ${STAGES.map(([n]) => {
          const items = active.filter((j) => Number(j.stage) === n);
          if (!items.length) return "";
          return `<details class="stage" ${n === openN ? "open" : ""} id="st-${n}">
            <summary><span class="st-n">${num(n)}</span><div class="grow"><b>${t("st_" + n)}</b><div class="muted xsmall">${(items.length === 1 ? t("st_item1") : items.length === 2 ? t("st_item2") : t("st_items", { n: num(items.length) }))}</div></div>${ic("chev", "sm chev-d")}</summary>
            <div class="st-body">
              <div class="st-note">${ic("alert", "xs")} <span>${t("stn_" + n)}</span></div>
              ${items.map((j) => `<a class="st-item" href="#/new/${j.service}/job/${j.id}">${svcIcon(j.service, "li-ic sm")}<div class="grow"><div>${esc(jtName(j))}</div><div class="muted xsmall">${svcName(j.service)} • ${t("from_price", { p: money(j.market_price) })}${j.unit !== "job" ? " / " + t("u_" + j.unit) : ""}</div></div>${ic("chev", "rtl-flip sm")}</a>`).join("")}
            </div>
          </details>`;
        }).join("")}
      </div>
      <div class="guide small" style="margin-top:14px">${ic("shieldok", "xs")} ${t("finish_foot")}</div>`);
    if (openN && $("#st-" + openN)) $("#st-" + openN).scrollIntoView({ block: "center" });
  }

  async function viewNewRequest(service, prefTech, jobId, preQty) {
    if (!SERVICES[service]) { location.hash = "#/"; return; }
    const simple = S.simple && S.simple.jobId === jobId ? S.simple : null;
    S.simple = null;
    let voice = null, rec = null, recT = null;
    let jt = null, price = 0, when = "now", qty = 1, useCredit = Number(S.profile.credit) > 0, answers = {};
    const files = [];
    const jobs = S.jobTypes.filter((j) => j.service === service && j.active);
    const pre = jobId ? jobs.find((j) => j.id === jobId) : null;
    const repJobs = jobs.filter((j) => j.kind !== "finish"), finJobs = jobs.filter((j) => j.kind === "finish" && (proMode() || (pre && pre.id === j.id)));
    const chip = (j) => `<button class="chip" data-j="${j.id}">${esc(jtName(j))}${j.unit !== "job" ? ` <span class="unit-tag">/${t("u_" + j.unit)}</span>` : ""}</button>`;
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
      </div>
      <div class="sheet">
        <div class="grab"></div>
        <div class="row" style="margin-bottom:6px">${backBtn("#/")}${svcIcon(service, "li-ic")}<div class="grow"><h3 style="font-size:19px">${simple ? esc(simple.title) : svcName(service)}</h3>${simple ? `<div class="muted xsmall">${svcName(service)}</div>` : ""}</div>${guaranteeChip()}</div>
        ${pt ? `<div class="rebook-banner">${avatar(pt)}<div class="grow"><b>${esc(pt.full_name)}</b> ${verifiedTag(pt)}<div class="muted small">${t("rebook_with", { n: firstName(pt.full_name) })}</div></div></div>` : ""}
        ${addrs.length ? `<div class="addr-chips">${addrs.map((a) => `<button class="chip addr" data-id="${a.id}">${ic("home", "xs")} ${esc(a.label || a.address.slice(0, 18))}</button>`).join("")}</div>` : ""}
        <div class="muted small">${t("move_map")}</div>
        ${simple ? `<div class="simple-note">${ic("check", "xs")}<span class="grow">${t("simple_note")}</span><button class="link small" id="chgJob">${t("simple_change")}</button></div>` : ""}
        <div id="jobsWrap" class="${simple ? "hidden" : ""}"><label>${t("job_type")}</label>
        <div id="jobs">
          ${pre && pre.kind === "finish" ? `<div class="stage-tag">${t("stage_n", { n: num(pre.stage) })} • ${t("st_" + pre.stage)}</div>` : ""}
          ${repJobs.length && !(pre && pre.kind === "finish") ? `<div class="sub-h">${t("kind_repair")}</div><div class="chips">${repJobs.map(chip).join("")}</div>` : ""}
          ${finJobs.length ? `<div class="sub-h">${t("kind_finish")}</div><div class="chips">${finJobs.map(chip).join("")}</div>` : ""}
          ${pre && pre.kind === "finish" && repJobs.length ? `<div class="sub-h">${t("kind_repair")}</div><div class="chips">${repJobs.map(chip).join("")}</div>` : ""}
        </div></div>
        <div id="qtyBox" style="display:none">
          <label id="qtyLbl"></label>
          <div class="stepper qty"><button id="qm">−</button><input id="qty" type="number" inputmode="decimal" min="1" value="1"/><button id="qp">+</button></div>
          <div class="muted xsmall" id="qtyNote">${t("qty_note")}</div>
        </div>
        <div id="factors"></div>
        <details class="card mats-est" id="matsEst" style="display:none"><summary><div class="row"><div class="li-ic mat-ic">${ic("list")}</div><div class="grow"><b>${t("calc_est")}</b><div class="muted xsmall">${t("calc_est_sub")}</div></div>${ic("chev", "sm chev-d")}</div></summary><div id="matsBody"></div></details>
        <div class="card price-card" id="priceCard" style="margin-top:14px;display:none">
          <div class="row between"><span class="muted">${t("market_avg")}</span><span class="strike" id="mk"></span></div>
          <div class="center" style="margin-top:8px"><div class="muted small">${t("offer_your_fare")}</div></div>
          <div class="stepper"><button id="minus">−</button><div class="val" id="pv"></div><button id="plus">+</button></div>
          <div class="center" style="margin-top:6px"><span class="save" id="sv"></span></div>
          <div class="muted small center" id="ph2" style="margin-top:4px"></div>
          <details class="fair-why"><summary>${ic("check", "xs")} ${t("fair_why")}</summary><div id="basis"></div></details>
          ${Number(S.profile.credit) > 0 ? `<label class="switch slim" style="margin-top:12px"><span class="toggle sm"><input type="checkbox" id="uc" checked/><i></i></span><span class="grow small">${ic("gift", "xs")} ${t("use_credit", { n: money(S.profile.credit) })}</span></label>` : ""}
        </div>
        <div id="inspect"></div>
        <label>${t("describe")}</label>
        <textarea id="desc" placeholder="${t("describe_ph")}"></textarea>
        <div class="photos" id="prev"><label class="photo-add" for="phf" style="margin:0">${ic("camera")}</label></div>
        <input id="phf" type="file" accept="image/*" multiple class="hidden" />
        <div id="voiceBox">${window.MediaRecorder ? `<button class="btn light small rec-btn" id="rec">${ic("mic", "sm")} <span>${t("voice_rec")}</span></button>` : ""}</div>
        <label>${t("address")}</label>
        <input id="addr" placeholder="${t("address_ph")}" />
        <label class="switch slim" style="margin-top:10px"><span class="toggle sm"><input type="checkbox" id="saveAddr"/><i></i></span><span class="grow small">${t("save_address")}</span></label>
        <input id="addrLbl" placeholder="${t("addr_label_ph")}" style="display:none;margin-top:8px"/>
        <label>${t("when")}</label>
        <div class="seg" id="when">${WHENS.map((k) => `<button data-w="${k}" class="${k === when ? "on" : ""}">${t("when_" + k)}</button>`).join("")}</div>
        <div class="muted small" style="margin-top:12px">${t("parts_note")}</div>
        <button class="btn" id="send">${t("find_tech")}</button>
      </div>`, true);

    const map = makeMap($("#nmap"), S.lastLoc || CAIRO, S.lastLoc ? 17 : 12, { gmaps: () => { const c = map.getCenter(); return gmPlace([c.lat, c.lng]); } });
    let located = !!S.lastLoc;
    const locate = (silent) => getPosition().then((l) => { located = true; map.setView(l, 17); }).catch((e) => { if (!silent) toast(errMsg(e), true); });
    $("#me").onclick = () => locate(false);
    if (!S.lastLoc) locate(true);
    map.on("movestart", () => { located = true; });

    $$(".addr").forEach((b) => (b.onclick = () => {
      const a = addrs.find((x) => x.id === b.dataset.id);
      if (!a) return;
      map.setView([a.lat, a.lng], 17); located = true;
      $("#addr").value = a.address;
      $$(".addr").forEach((x) => x.classList.toggle("on", x === b));
    }));
    $("#saveAddr").onchange = () => { $("#addrLbl").style.display = $("#saveAddr").checked ? "" : "none"; };
    if ($("#uc")) $("#uc").onchange = () => { useCredit = $("#uc").checked; };

    const market = () => fairMarket(jt, qty, answers, when).market;
    const drawBasis = () => {
      const fm = fairMarket(jt, qty, answers, when), u = unitOf(jt), lines = [];
      lines.push(`<div class="row between"><span>${t("basis_unit")}</span><b>${money(jt.market_price)}${u !== "job" ? " / " + t("u_" + u) : ""}</b></div>`);
      if (u !== "job") lines.push(`<div class="row between"><span>${t("basis_qty")}</span><b>${num(qty)} ${t("u_" + u)}</b></div>`);
      jtFactors(jt).forEach((f) => { const o = f.o[optIdx(f, answers)], m = Number(o.m); if (m !== 1) lines.push(`<div class="row between"><span>${esc(fText(o))}</span><b dir="ltr">${m > 1 ? "+" : "−"}${num(Math.round(Math.abs(m - 1) * 100))}%</b></div>`); });
      if (isUrgent(jt, when)) lines.push(`<div class="row between"><span>${t("basis_urgent")}</span><b dir="ltr">+${num(Number(S.settings.urgent_pct || 10))}%</b></div>`);
      if (fm.minApplied) lines.push(`<div class="row between"><span>${t("basis_min")}</span><b>${money(jt.min_charge)}</b></div>`);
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
    const drawMatsEst = () => {
      const has = Array.isArray(jt.materials) && jt.materials.length;
      $("#matsEst").style.display = has ? "" : "none";
      if (has) $("#matsBody").innerHTML = matsTable(calcMats([{ j: jt, qty: unitOf(jt) === "job" ? 1 : qty, ans: answers }])) + `<div class="muted xsmall" style="margin-top:8px">${t("calc_est_note")}</div>`;
    };
    const showPrice = () => {
      if (!jt) return;
      drawBasis(); drawMatsEst();
      const mk = market(), ap = appPrice(mk), fl = floorPrice(ap);
      price = Math.min(Math.max(price || ap, fl), mk);
      $("#priceCard").style.display = "";
      $("#mk").textContent = money(mk);
      $("#pv").innerHTML = money(price);
      $("#sv").innerHTML = mk > price ? `${ic("check", "sm")} ${t("you_save", { n: money(mk - price) })}` : "";
      $("#ph2").textContent = unitOf(jt) === "job" ? t("suggested", { a: money(ap), f: money(fl), m: money(mk) })
        : `${t("per_unit", { p: money(jt.market_price), u: t("u_" + jt.unit) })} • ${t("suggested", { a: money(ap), f: money(fl), m: money(mk) })}`;
      $("#minus").disabled = price <= fl; $("#plus").disabled = price >= mk;
    };
    const stepAmt = () => (price >= 2000 ? 50 : 10);
    $$("#jobs .chip").forEach((b) => (b.onclick = () => {
      jt = jobType(Number(b.dataset.j)); price = 0; answers = {};
      $$("#jobs .chip").forEach((x) => x.classList.toggle("on", x === b));
      const u = unitOf(jt);
      $("#qtyBox").style.display = u === "job" ? "none" : "";
      if (u !== "job") { $("#qtyLbl").textContent = t("qty_" + u); qty = u === "m2" ? 20 : u === "point" ? 10 : 1; $("#qty").value = qty; }
      else qty = 1;
      drawFactors();
      const items = checklist(jt);
      $("#inspect").innerHTML = items.length ? `<details class="card inspect-prev"><summary><div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><b>${t("inspect_preview")}</b><div class="muted small">${t("inspect_preview_sub")}</div></div>${ic("chev", "sm chev-d")}</div></summary>${checklistBlock(jt, false)}</details>` : "";
      showPrice();
    }));
    const setQty = (v) => { qty = Math.max(1, Math.min(10000, Math.round(v * 10) / 10 || 1)); $("#qty").value = qty; price = 0; showPrice(); };
    $("#qm").onclick = () => setQty(qty - (unitOf(jt) === "m2" ? 5 : 1));
    $("#qp").onclick = () => setQty(qty + (unitOf(jt) === "m2" ? 5 : 1));
    $("#qty").onchange = () => setQty(Number($("#qty").value));
    $("#minus").onclick = () => { price -= stepAmt(); showPrice(); };
    $("#plus").onclick = () => { price += stepAmt(); showPrice(); };
    $$("#when button").forEach((b) => (b.onclick = () => { when = b.dataset.w; $$("#when button").forEach((x) => x.classList.toggle("on", x === b)); if (jt) { price = 0; showPrice(); } }));
    if (pre) {
      const pb = $(`#jobs .chip[data-j="${pre.id}"]`);
      if (pb) { pb.click(); if (preQty && unitOf(pre) !== "job") setQty(preQty); if (!simple) setTimeout(() => pb.scrollIntoView({ block: "center", behavior: "smooth" }), 300); }
    }
    if ($("#chgJob")) $("#chgJob").onclick = () => { $("#jobsWrap").classList.remove("hidden"); $(".simple-note").remove(); };
    // voice note (up to 60 s)
    const drawVoice = () => {
      const box = $("#voiceBox");
      if (voice) box.innerHTML = `<div class="voice-row"><audio controls src="${voice.url}"></audio><button class="me-del" id="vdel" aria-label="${t("delete")}">${ic("close", "xs")}</button></div>`;
      else box.innerHTML = `<button class="btn light small rec-btn" id="rec">${ic("mic", "sm")} <span>${t("voice_rec")}</span></button>`;
      if ($("#vdel")) $("#vdel").onclick = () => { URL.revokeObjectURL(voice.url); voice = null; drawVoice(); };
      if ($("#rec")) $("#rec").onclick = toggleRec;
    };
    const toggleRec = async () => {
      if (rec && rec.state === "recording") { rec.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => {
          clearInterval(recT); stream.getTracks().forEach((tr) => tr.stop());
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          voice = blob.size > 1000 ? { blob, url: URL.createObjectURL(blob) } : null;
          drawVoice();
        };
        rec.start();
        let sec = 0;
        $("#rec").classList.add("on"); $("#rec span").textContent = t("voice_stop", { s: num(0) });
        recT = setInterval(() => { sec++; if ($("#rec span")) $("#rec span").textContent = t("voice_stop", { s: num(sec) }); if (sec >= 60) rec.stop(); }, 1000);
      } catch (e) { toast(t("voice_denied"), true); }
    };
    if ($("#rec")) $("#rec").onclick = toggleRec;
    $("#phf").onchange = () => {
      files.length = 0;
      Array.from($("#phf").files).slice(0, 3).forEach((f) => files.push(f));
      $("#prev").innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" />`).join("") + `<label class="photo-add" for="phf" style="margin:0">${ic("camera")}</label>`;
    };
    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const description = $("#desc").value.trim();
      if (!jt) throw new Error(t("e_job"));
      if (!description && !voice) throw new Error(t("e_desc"));
      if (!located) throw new Error(t("e_loc"));
      const address = $("#addr").value.trim();
      if (!address) throw new Error(t("e_addr"));
      const c = map.getCenter();
      const btn = $("#send");
      btn.textContent = t("sending");
      try {
        const photos = [];
        for (let i = 0; i < files.length; i++) photos.push(publicUrl(await upload("photos", files[i], "p" + i)));
        let voice_url = null;
        if (voice) {
          const ext = (voice.blob.type.split("/")[1] || "webm").split(";")[0];
          const vp = `${S.session.user.id}/${Date.now()}_voice.${ext}`;
          const { error: ve } = await sb.storage.from("photos").upload(vp, voice.blob, { contentType: voice.blob.type || "audio/webm" });
          if (!ve) voice_url = publicUrl(vp);
        }
        const row = {
          customer_id: S.profile.id, service, job_type_id: jt.id, description: description || t("voice_desc"), photos, quantity: qty, answers, voice_url,
          lat: c.lat, lng: c.lng, address, when_text: when, offered_price: price, use_credit: useCredit && Number(S.profile.credit) > 0,
        };
        if (prefTech) row.preferred_tech = prefTech;
        const { data, error } = await sb.from("requests").insert(row).select().single();
        if (error) throw error;
        if ($("#saveAddr").checked) await sb.from("addresses").insert({ user_id: S.profile.id, label: $("#addrLbl").value.trim(), address, lat: c.lat, lng: c.lng });
        location.hash = "#/req/" + data.id;
      } catch (err) { btn.textContent = t("find_tech"); throw err; }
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
          : `<span class="eta-big">${digits(rem.min)}<small>${t("minutes")}</small></span><span class="muted small">${fmtDist(rem.km)}${route.ok ? "" : " • " + t("route_approx")}</span><span class="live-tag">${t("live")}</span>`;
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
        const jt = jobType(r.job_type_id);
        const head = `
          <div class="row" style="margin-bottom:12px">
            ${backBtn("#/my")}${svcIcon(r.service, "li-ic")}
            <div class="grow"><h3>${esc(jobName(r))}</h3><div class="muted small">${timeAgo(r.created_at)} • ${t("when_" + r.when_text)}${qtyText(r) ? " • " + qtyText(r) : ""}</div></div>
            ${badge(r.status)}
          </div>`;

        if (r.status === "open") {
          const { data: offers } = await sb.from("offers").select("*").eq("request_id", id).eq("status", "pending").order("price");
          const live = (offers || []).filter((o) => offerDeadline(o) > Date.now());
          const ids = new Set(live.map((o) => o.id));
          if (seen && [...ids].some((x) => !seen.has(x))) { beep(); toast(t("new_offer")); }
          seen = ids;
          const techs = await profilesMap(live.map((o) => o.technician_id));
          const deadline = searchDeadline(r);
          const timeUp = deadline <= Date.now();
          const room = r.market_price ? Number(r.market_price) - Number(r.offered_price) : 100;
          let body = head;

          if (live.length) {
            body += `<div class="row between" style="margin:4px 0 10px">
              <h2 style="margin:0">${t("offers_n", { n: num(live.length) })}</h2>
              <span class="muted small">${t("your_fare")} <b>${money(r.offered_price)}</b></span></div>`;
            body += live.map((o, i) => {
              const tp = techs[o.technician_id] || {};
              const save = r.market_price ? Number(r.market_price) - Number(o.price) : 0;
              return `<div class="card offer sec ${i === 0 ? "best" : ""}" data-deadline="${offerDeadline(o)}" data-total="${OFFER_SEC * 1000}">
                ${i === 0 && live.length > 1 ? `<div class="best-tag">${t("best")}</div>` : ""}
                <div class="row top">
                  <a href="#/tech/${tp.id}">${avatar(tp)}</a>
                  <div class="grow">
                    <h3><a href="#/tech/${tp.id}" class="plain">${esc(tp.full_name || t("technician"))}</a> ${verifiedTag(tp)}</h3>
                    <div class="small">${stars(tp.rating_avg, tp.rating_count)} • ${num(tp.jobs_count || 0)} ${t("jobs")}${tp.years_exp ? ` • ${t("years_exp", { n: num(tp.years_exp) })}` : ""}</div>
                    <div class="muted small">${ic("clock", "sm")} ${t("arrives_in", { n: num(o.eta_minutes) })}</div>
                  </div>
                  <div style="text-align:end"><div class="price-lg">${money(o.price)}</div>
                    ${save > 0 ? `<div class="save small">${t("saved_n", { n: money(save) })}</div>` : ""}
                    <div class="cd-pill">${ic("clock", "sm")} <span class="cd-time"></span></div></div>
                </div>
                <div class="actions">
                  <button class="btn ghost decline" data-id="${o.id}">${t("decline")}</button>
                  <button class="btn accept" data-id="${o.id}" data-p="${o.price}" data-n="${esc(tp.full_name || "")}">${t("accept")}</button>
                </div>
                <div class="cd-track"></div><div class="cd-bar"></div>
              </div>`;
            }).join("");
            if (!timeUp) body += `<div class="card flat row" style="margin-top:4px">${ring(deadline, SEARCH_SEC * 1000, "", "sm")}<div class="grow"><b>${t("searching")}</b><div class="muted small">${t("time_left")}</div></div></div>`;
          } else if (!timeUp) {
            body += `
              <div class="near-wrap"><div id="nearMap" class="map near-map"></div>
                <div class="near-chip" id="nearChip"><span class="muted small">${ic("radar", "xs")} ${t("near_loading")}</span></div></div>
              <div class="card center">
                ${ring(deadline, SEARCH_SEC * 1000, t("time_left"))}
                <h3><span class="pulse-dot"></span> ${t("searching")}</h3>
                <div class="muted small">${t("searching_sub")}</div>
                <div class="divider"></div>
                <div class="row between"><span class="muted">${t("your_fare")}</span><span class="price brand">${money(r.offered_price)}</span></div>
                ${r.market_price ? `<div class="row between"><span class="muted small">${t("market")}</span><span class="strike small">${money(r.market_price)}</span></div>` : ""}
                ${room > 0 ? `<div class="muted small" style="margin-top:12px">${t("raise_hint")}</div>
                  <div class="quick">${[10, 20, 50].filter((n) => n <= room).map((n) => `<button class="raise" data-n="${n}">+${num(n)}</button>`).join("")}</div>` : ""}
              </div>`;
          } else {
            const opts = [0, 10, 20, 50].filter((n) => n <= Math.max(0, room)).slice(0, 3);
            body += `
              <div class="card center">
                <div class="times-up-ic">${ic("clock", "lg")}</div>
                <h3>${t("times_up")}</h3>
                <div class="muted small">${t("times_up_sub")}</div>
                ${opts.map((n, i) => `<button class="btn ${i === opts.length - 1 ? "" : "light"} again" data-n="${n}">${t("search_again", { n: money(Number(r.offered_price) + n) })}</button>`).join("")}
              </div>`;
          }
          body += `<button class="btn link" id="cancel">${t("cancel_req")}</button>`;
          S.maps.forEach((m) => m.remove()); S.maps = [];
          render(body);
          mountNearMap(r).catch(console.error);
        } else if (r.status !== "cancelled") {
          const [tpm, tPhone] = await Promise.all([profilesMap([r.technician_id]), getContact(r.id, r.status)]);
          const tp = tpm[r.technician_id] || {};
          const live = LIVE.includes(r.status);
          const gEnd = guaranteeEnd(r);
          const cash = Number(r.final_price) - Number(r.credit_used || 0);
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
                  <div class="small">${stars(tp.rating_avg, tp.rating_count)} • ${num(tp.jobs_count || 0)} ${t("jobs")}</div>
                  ${guaranteeChip()}</div>
                <div style="text-align:end"><div class="price-lg">${money(r.final_price)}</div>
                  ${r.market_price && Number(r.market_price) > Number(r.final_price) ? `<div class="save small">${t("saved_n", { n: money(Number(r.market_price) - Number(r.final_price)) })}</div>` : ""}
                  ${Number(r.credit_used) > 0 ? `<div class="muted xsmall">${t("pay_cash")}: <b>${money(cash)}</b></div>` : ""}</div>
              </div>
              ${trackStepper(r.status)}
              ${CHAT_OPEN.includes(r.status) ? `${!tPhone ? `<div class="lock-note">${ic("shield", "xs")} ${t("phone_locked")}</div>` : ""}<div class="row">
                ${callBtn(tPhone, t("call_tech"))}
                <a class="btn light small grow chat-btn" href="#/chat/${r.id}">${ic("chat", "sm")} ${t("chat")} <span class="dot-n hidden" id="chatN"></span></a>
              </div>` : ""}
            </div>`;
          if (r.status === "review" || r.status === "working") {
            const items = checklist(jt);
            body += `<div class="card review-card ${r.status === "review" ? "hot" : ""}">
              <div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><h3>${t("inspect_title")}</h3><div class="muted small">${t("inspect_sub")}</div></div></div>
              ${checklistBlock(jt, r.status === "review")}
              ${r.status === "review" ? `<div class="review-cd" data-deadline="${new Date(r.review_at).getTime() + REVIEW_SEC * 1000}" data-total="${REVIEW_SEC * 1000}">
                  <div class="cd-track"></div><div class="cd-bar"></div><span class="muted xsmall">${ic("clock", "xs")} <span class="cd-time"></span></span></div>
                <button class="btn ok" id="confirm" ${items.length ? "disabled" : ""}>${ic("check", "sm")} ${t("confirm_receipt")}</button>
                <button class="btn link" id="issue">${ic("flag", "sm")} ${t("has_issue")}</button>` : ""}
            </div>`;
          }
          if (r.status === "done") {
            const { data: rt } = await sb.from("ratings").select("*").eq("request_id", id).maybeSingle();
            const valid = gEnd && gEnd > new Date();
            body += `<div class="card g-card ${valid ? "" : "ended"}">
              <div class="row"><div class="g-badge sm">${ic("shieldok")}</div><div class="grow"><b>${t("guarantee")}</b><div class="muted small">${valid ? t("guarantee_until", { d: fmtDate(gEnd) }) : t("guarantee_ended")}</div></div>
              ${valid ? `<button class="btn small light" id="claim" style="width:auto;margin:0">${t("claim_guarantee")}</button>` : ""}</div>
            </div>
            <a class="btn" href="#/new/${r.service}/tech/${r.technician_id}">${ic("refresh", "sm")} ${t("rebook")}</a>
            <a class="btn light" href="#/receipt/${r.id}" style="margin-bottom:12px">${ic("receipt", "sm")} ${t("view_receipt")}</a>`;
            body += rt
              ? `<div class="card center"><div class="stars" style="font-size:24px">${"★".repeat(rt.stars)}</div><div class="muted">${esc(rt.comment)}</div></div>`
              : `<div class="card center"><h3>${t("how_was")}</h3>
                  <div class="big-stars" id="st">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}">${ic("star")}</button>`).join("")}</div>
                  <textarea id="cm" placeholder="${t("rate_ph")}"></textarea>
                  <button class="btn" id="rate">${t("send_rating")}</button></div>`;
          }
          if (r.status !== "done") body += materialsCard(r, "customer") + suppliersBlock(r.service, true, [r.lat, r.lng], matList(r).length ? "" : "sup_note_customer", matList(r).length ? matText(r) : "");
          else if (matList(r).length) body += materialsCard(r, "customer");
          body += `<div class="card flat row">${ic("pin", "sm")}<div class="grow small muted">${esc(r.address)}</div></div>
            <button class="btn link" id="report">${ic("alert", "sm")} ${t("problem")}</button>`;
          render(body);
          if (live) disposeTrack = mountTracking(r, tp);
          if (CHAT_OPEN.includes(r.status)) chatBadge(r.id);
          bindMaterials(r);
        } else {
          render(head + `<div class="card empty">${ic("close")}<div>${t("cancelled_msg")}</div><a class="btn" href="#/new/${r.service}">${t("order_again")}</a></div>`);
        }
        bind(r);
      } finally { busy = false; }
    };

    const bind = (r) => {
      $$(".accept").forEach((b) => (b.onclick = () => run(b, async () => {
        if (!(await confirmBox(t("accept_q", { n: b.dataset.n }), t("accept_sub", { p: money(b.dataset.p) }), t("accept_ok")))) return;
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
      if ($("#cancel")) $("#cancel").onclick = (e) => run(e.currentTarget, async () => {
        if (!(await confirmBox(t("cancel_q"), t("cancel_sub"), t("cancel_req"), true))) return;
        const { error } = await sb.from("requests").update({ status: "cancelled" }).eq("id", r.id);
        if (error) throw error;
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
        const body = await askText(q, t("problem_ph"));
        if (!body) return;
        const { error } = await sb.from("reports").insert({ request_id: r.id, reporter_id: S.profile.id, body, kind });
        if (error) throw error;
        toast(kind === "warranty" ? t("claim_sent") : t("problem_sent"));
      };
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
        ${overdue ? `<span class="badge amber">${t("maint_due")}</span>` : `<span class="badge">${t("maint_in", { n: num(Math.max(1, Math.ceil((m.due - new Date()) / 864e5))) })}</span>`}</div>
      <a class="btn small ${overdue ? "" : "light"}" style="width:100%;margin-top:12px" href="#/new/${m.r.service}${m.r.technician_id ? "/tech/" + m.r.technician_id : ""}">${ic("refresh", "xs")} ${tp.full_name ? t("maint_book_with", { n: firstName(tp.full_name) }) : t("maint_book")}</a>
      <div class="cd-track"></div><div class="cd-bar"></div>
    </div>`;
  };

  async function viewHomeFile() {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const { data, error } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const reqs = data || [];
    const done = reqs.filter((r) => r.status === "done");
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
            <div style="margin-top:6px">${gOn ? `<span class="g-chip">${ic("shieldok", "xs")} ${t("guarantee_until", { d: fmtDate(g) })}</span>` : `<span class="badge">${t("guarantee_ended")}</span>`}</div>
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
        <div>${verifiedTag(tp)} ${guaranteeChip()}</div>
        ${tp.area ? `<div class="muted small">${ic("pin", "xs")} ${esc(tp.area)}</div>` : ""}
      </div>
      <div class="kpis three">
        <div class="card"><div class="num">★ ${num(Number(tp.rating_avg || 0).toFixed(1))}</div><div class="muted small">${t("rating")}</div></div>
        <div class="card"><div class="num">${num(tp.jobs_count || 0)}</div><div class="muted small">${t("jobs")}</div></div>
        <div class="card"><div class="num">${num(tp.years_exp || 0)}</div><div class="muted small">${t("years")}</div></div>
      </div>
      ${tp.bio ? `<div class="card"><p style="margin:0">${esc(tp.bio)}</p></div>` : ""}
      <div class="card"><div class="muted small" style="margin-bottom:8px">${t("services_lbl")}</div>
        <div class="chips">${(tp.services || []).map((k) => `<span class="chip on">${ic(SERVICES[k] || "tools", "xs")} ${svcName(k)}</span>`).join("")}</div>
        <div class="muted xsmall" style="margin-top:10px">${t("member_since", { d: fmtDate(tp.created_at) })}</div>
      </div>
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
    const cash = Number(r.final_price || 0) - Number(r.credit_used || 0);
    const gEnd = guaranteeEnd(r);
    const line = (k, v, cls = "") => `<div class="rc-line ${cls}"><span>${k}</span><b>${v}</b></div>`;
    render(`
      <div class="row no-print" style="margin-bottom:12px">${backBtn(S.profile.role === "customer" ? "#/req/" + id : "#/job/" + id)}<h1 class="grow" style="margin:0">${t("receipt_t")}</h1></div>
      <div class="receipt" id="rc">
        <div class="rc-head">
          <div class="rc-brand"><span class="logo-mark"></span><span class="wordmark">inwork</span></div>
          <div class="rc-ok">${ic("check")}</div>
          <div class="rc-total">${money(r.final_price)}</div>
          <div class="muted small">${esc(jobName(r))}${qtyText(r) ? " • " + qtyText(r) : ""}</div>
        </div>
        <div class="rc-cut"></div>
        <div class="rc-body">
          ${line(t("receipt_no"), `<span dir="ltr">#${no}</span>`)}
          ${line(t("date"), fmtDate(r.done_at || r.created_at))}
          ${line(t("technician"), `${esc(tp.full_name || "")} ${verifiedTag(tp)}`)}
          ${line(t("the_customer"), esc(cp.full_name || ""))}
          ${line(svcName(r.service), esc(jobName(r)))}
          ${r.quantity && Number(r.quantity) !== 1 ? line(t("qty"), qtyText(r)) : ""}
          <div class="rc-sep"></div>
          ${r.market_price ? line(t("market_ref"), `<span class="strike">${money(r.market_price)}</span>`) : ""}
          ${line(t("labour"), money(r.final_price))}
          ${saved ? line(t("you_saved"), money(saved), "ok") : ""}
          ${Number(r.credit_used) > 0 ? line(t("credit_used"), "− " + money(r.credit_used), "ok") : ""}
          <div class="rc-sep"></div>
          ${line(t("pay_cash"), money(cash), "big")}
          ${gEnd ? `<div class="rc-g">${ic("shieldok", "sm")} ${t("guarantee_until", { d: fmtDate(gEnd) })}</div>` : ""}
          <div class="muted xsmall" style="margin-top:10px">${t("receipt_note")}</div>
        </div>
      </div>
      <div class="row no-print" style="gap:10px;margin-top:14px">
        <button class="btn light grow" id="pr">${ic("doc", "sm")} ${t("print")}</button>
        <button class="btn grow" id="sh">${ic("share", "sm")} ${t("share")}</button>
      </div>`);
    $("#pr").onclick = () => window.print();
    $("#sh").onclick = async () => {
      const txt = `inwork — ${t("receipt_t")} #${no}\n${jobName(r)}${qtyText(r) ? " (" + qtyText(r) + ")" : ""}\n${t("technician")}: ${tp.full_name || ""}\n${t("labour")}: ${money(r.final_price)}\n${saved ? t("you_saved") + ": " + money(saved) + "\n" : ""}${t("pay_cash")}: ${money(cash)}\n${gEnd ? t("guarantee_until", { d: fmtDate(gEnd) }) : ""}`;
      if (navigator.share) { try { await navigator.share({ title: t("receipt_t"), text: txt }); } catch (e) { /* cancelled */ } }
      else { try { await navigator.clipboard.writeText(txt); toast(t("copied")); } catch (e) { /* ignore */ } }
    };
  }

  // ======================= CHAT =======================
  async function viewChat(id) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
    if (error) throw error;
    const otherId = r.customer_id === S.profile.id ? r.technician_id : r.customer_id;
    const [opm, oPhone] = await Promise.all([profilesMap([otherId]), getContact(id, r.status)]);
    const other = opm[otherId] || {};
    const open = CHAT_OPEN.includes(r.status);
    const backTo = S.profile.role === "customer" ? "#/req/" + id : "#/job/" + id;
    render(`
      <div class="chat">
        <div class="chat-head">${backBtn(backTo)}${avatar(other)}<div class="grow"><b>${esc(other.full_name || "")}</b> ${verifiedTag(other)}<div class="muted xsmall">${esc(jobName(r))}</div></div>
          ${oPhone ? `<a class="icon-btn" href="tel:${esc(oPhone)}">${ic("phone", "sm")}</a>` : ""}</div>
        <div class="chat-guard">${ic("shieldok", "xs")} ${t("chat_guard")}</div>
        <div class="chat-body" id="cb"><div class="loading"><div class="spinner"></div></div></div>
        ${open ? `<form class="chat-input" id="cf"><input id="ci" autocomplete="off" placeholder="${t("type_msg")}" maxlength="1000"/><button class="send-btn" type="submit">${ic("send", "rtl-flip")}</button></form>`
          : `<div class="chat-closed muted small">${t("chat_closed")}</div>`}
      </div>`, true);
    const msgs = [];
    const bubble = (m) => `<div class="msg ${m.sender_id === S.profile.id ? "me" : ""}"><div class="b">${esc(m.body)}</div><span class="tm">${fmtTime(m.created_at)}</span></div>`;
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
    const chosen = new Set((p.services || []).slice(0, 1));
    render(`
      <h1>${t("tech_onb")}</h1>
      <div class="muted" style="margin-bottom:12px">${t("tech_onb_sub")}</div>
      <div class="card">
        <label style="margin-top:0">${t("your_trade")}</label><div class="muted xsmall" style="margin:-2px 0 4px">${t("one_trade_note")}</div>
        ${GROUPS.map(([g, list]) => `<div class="grp-h">${t(g)}</div><div class="tiles" id="svcs-${g}">${list.map((k) => `<div class="tile pick ${chosen.has(k) ? "on" : ""}" data-s="${k}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></div>`).join("")}</div>`).join("")}
        <label>${t("work_area")}</label><input id="area" placeholder="${t("area_ph")}" value="${esc(p.area)}" />
        <label>${t("years")}</label><input id="yrs" type="number" inputmode="numeric" min="0" max="60" value="${p.years_exp ?? ""}" />
        <label>${t("id_front")}</label><input id="idf" type="file" accept="image/*" />
        <label>${t("id_back")}</label><input id="idb" type="file" accept="image/*" />
        <div class="card flat row" style="margin-top:12px">${ic("shield")}<div class="muted small">${t("id_note")}</div></div>
        <button class="btn" id="go">${t("submit_review")}</button>
      </div>`);
    $$(".tile.pick").forEach((b) => (b.onclick = () => {
      chosen.clear(); chosen.add(b.dataset.s);
      $$(".tile.pick").forEach((x) => x.classList.toggle("on", x === b));
    }));
    $("#go").onclick = (e) => run(e.currentTarget, async () => {
      if (!chosen.size) throw new Error(t("e_trade"));
      if (!$("#area").value.trim()) throw new Error(t("e_area"));
      if (!$("#idf").files[0] || !$("#idb").files[0]) throw new Error(t("e_ids"));
      const f = await upload("private", $("#idf").files[0], "id_front");
      const b = await upload("private", $("#idb").files[0], "id_back");
      const upd = { services: [...chosen], area: $("#area").value.trim(), id_front_path: f, id_back_path: b };
      if ($("#yrs").value !== "") upd.years_exp = Math.max(0, Math.min(60, Number($("#yrs").value)));
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(S.profile, upd);
      router();
    });
  }

  function viewTechPending() {
    const p = S.profile;
    const blocked = p.status === "blocked";
    render(`
      <div class="card center" style="margin-top:20px">
        ${blocked ? ic("alert", "lg") : `<div class="radar"><span></span><span></span><span></span><div class="core">${ic("shield")}</div></div>`}
        <h3>${t(blocked ? "blocked" : "in_review")}</h3>
        <div class="muted">${t(blocked ? "blocked_sub" : "in_review_sub")}</div>
      </div>
      <button class="btn ghost" id="out">${ic("logout", "sm")} ${t("logout")}</button>`);
    $("#out").onclick = async () => { await sb.auth.signOut(); };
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
    let eta = 30, known = null, busy = false, lastMine = {};
    const repeatCache = new Map();

    // an active job always comes first
    const { data: act } = await sb.from("requests").select("*").eq("technician_id", p.id).in("status", ["assigned", "on_the_way", "arrived", "working", "review"]).order("created_at", { ascending: false }).limit(1);
    const activeJob = act && act[0];

    render(`
      ${activeJob ? `<a class="active-job" href="#/job/${activeJob.id}">${svcIcon(activeJob.service, "li-ic")}<div class="grow"><b>${esc(jobName(activeJob))}</b><div>${LIVE.includes(activeJob.status) ? `<span class="live-tag">${t("live")}</span> ` : ""}${badge(activeJob.status)}</div></div>${ic("chev", "rtl-flip")}</a>` : ""}
      <div class="card">
        <label class="switch" style="margin:0">
          <span class="toggle"><input type="checkbox" id="on" ${online ? "checked" : ""}/><i></i></span>
          <div class="grow"><b>${t(online ? "online" : "offline")}</b><div class="muted small">${online ? t("online_sub", { n: num(RADIUS_KM) }) : t("offline_sub")}</div></div>
        </label>
      </div>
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
          sb.from("requests").select("*").eq("status", "open").gte("search_started_at", since)
            .in("service", p.services.length ? p.services : ["none"]).order("created_at", { ascending: true }).limit(50),
          sb.from("offers").select("*").eq("technician_id", p.id).eq("status", "pending"),
          sb.from("profiles").select("wallet_balance,lat,lng").eq("id", p.id).single(),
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
          .filter((r) => r.mine || !r.preferred_tech || minutesAgo(r.search_started_at || r.created_at) > 2)
          .filter((r) => (r.mine || r.km == null || r.km <= RADIUS_KM) && searchDeadline(r) > Date.now())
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
              <div class="inc-head">${svcIcon(r.service, "li-ic")}<div class="grow"><b>${esc(jobName(r))}</b><div class="small" style="color:#AEB7C6">${r.km != null ? `${num(r.km.toFixed(1))} ${t("km")} • ` : ""}${t("when_" + r.when_text)}</div></div></div>
              <div class="inc-body waiting-card">
                ${ring(offerDeadline(waiting), OFFER_SEC * 1000, t("waiting_customer"), "sec")}
                <div class="muted">${t("your_offer")}</div>
                <div class="price-lg" style="font-size:34px">${money(waiting.price)}</div>
                <button class="btn link withdraw" data-id="${waiting.id}">${t("withdraw")}</button>
              </div>
            </div>`;
        } else {
          const queue = list.filter((r) => !skipped.has(r.id) && !myLive.find((o) => o.request_id === r.id));
          if (!queue.length) {
            stage.innerHTML = `<div class="card center" style="padding:26px 16px">
              <div class="radar"><span></span><span></span><span></span><div class="core">${ic("radar")}</div></div>
              <h3>${t("waiting_requests")}</h3><div class="muted small">${t("waiting_requests_sub")}</div>
              <div class="my-svcs"><div class="muted xsmall">${t("my_svcs_lbl", { km: num(RADIUS_KM) })}</div>
                <div class="chips">${(p.services || []).slice(0, 1).map((k) => `<span class="chip on">${ic(SERVICES[k] || "tools", "xs")} ${svcName(k)}</span>`).join("")}</div>
                <a class="btn link small" href="#/profile/svcs">${ic("edit", "xs")} ${t("edit_svcs")}</a></div></div>
              ${S.profile.lat == null ? `<div class="guide">${t("no_loc")}</div>` : ""}`;
          } else {
            const r = queue[0];
            if (!repeatCache.has(r.customer_id)) {
              const { count: prev } = await sb.from("requests").select("id", { count: "exact", head: true }).eq("technician_id", p.id).eq("customer_id", r.customer_id).eq("status", "done");
              repeatCache.set(r.customer_id, (prev || 0) > 0);
            }
            const isRepeat = repeatCache.get(r.customer_id);
            const pctNow = isRepeat ? Number(S.settings.repeat_commission_pct ?? S.settings.commission_pct) : Number(S.settings.commission_pct);
            const max = r.market_price ? Number(r.market_price) : Number(r.offered_price) + 100;
            const stepN = Number(r.offered_price) >= 2000 ? 50 : 10;
            const quick = [1, 2, 3].map((n) => Number(r.offered_price) + n * stepN).filter((v) => v <= max);
            const fee = (Number(r.offered_price) * pctNow) / 100;
            stage.innerHTML = `
              <div class="incoming ${r.mine ? "mine" : ""}">
                ${r.mine ? `<div class="mine-tag">${ic("star", "xs")} ${t("rebook_tag")}</div>` : ""}
                ${isRepeat ? `<div class="repeat-tag">${ic("refresh", "xs")} ${t("repeat_tag", { n: num(pctNow), m: num(S.settings.commission_pct) })}</div>` : ""}
                <div class="inc-head">
                  ${ring(searchDeadline(r), SEARCH_SEC * 1000, "", "sm")}
                  <div class="grow"><div class="small" style="color:#AEB7C6">${t("new_request")}</div><b style="font-size:18px">${esc(jobName(r))}</b>
                    <div class="small" style="color:#AEB7C6">${r.km != null ? `${ic("pin", "sm")} ${num(r.km.toFixed(1))} ${t("km")} • ` : ""}${t("when_" + r.when_text)}${qtyText(r) ? " • " + qtyText(r) : ""}</div></div>
                  ${svcIcon(r.service, "li-ic")}
                </div>
                <div class="inc-body">
                  ${answersHtml(r)}
                  <div>${esc(r.description)}</div>
                  ${r.voice_url ? `<audio class="voice" controls preload="none" src="${esc(r.voice_url)}"></audio>` : ""}
                  ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
                  <div class="mini-map" id="rmap"></div>
                  <div class="fare"><div class="muted small">${t("customer_fare")}</div><div class="price-lg">${money(r.offered_price)}</div></div>
                  <label style="margin-top:4px">${t("eta")}</label>
                  <div class="seg" id="eta">${[15, 30, 45, 60].map((m) => `<button data-m="${m}" class="${m === eta ? "on" : ""}">${num(m)} ${t("minutes")}</button>`).join("")}</div>
                  <button class="btn take" data-p="${r.offered_price}">${t("accept_for", { n: money(r.offered_price) })}</button>
                  ${quick.length ? `<div class="muted small center" style="margin-top:12px">${t("or_offer")}</div>
                    <div class="quick">${quick.map((v) => `<button class="q" data-p="${v}">${money(v)}</button>`).join("")}</div>` : ""}
                  <div class="muted small center" style="margin-top:10px">${t("commission_note", { n: money(fee) })} • ${t("max_market", { n: money(max) })}</div>
                  <button class="btn ghost skip">${ic("skip", "sm ltr-flip")} ${t("skip")}</button>
                </div>
              </div>
              ${queue.length > 1 ? `<div class="queue-note">${t("more_requests", { n: num(queue.length - 1) })}</div>` : ""}`;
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
              if (Number(S.profile.wallet_balance) < fee2) throw new Error(t("e_balance", { n: money(fee2) }));
              const { error } = await sb.from("offers").insert({ request_id: r.id, technician_id: p.id, price, eta_minutes: eta });
              if (error) throw error;
              toast(t("offer_sent"));
              await reload();
            });
            $(".take").onclick = () => send(Number(r.offered_price));
            $$(".q").forEach((b) => (b.onclick = () => send(Number(b.dataset.p))));
            $(".skip").onclick = () => { skipped.add(r.id); saveSkipped(); reload(); };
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
        <div class="card"><div class="num">${started ? num(Math.round((done.length / started) * 100)) + "%" : "—"}</div><div class="muted small">${t("completion")}</div></div>
        <div class="card"><div class="num">${money(sum(done, (r) => Number(r.final_price || 0)))}</div><div class="muted small">${t("gross")}</div></div>
        <div class="card"><div class="num">${money(sum(done, (r) => Number(r.commission || 0)))}</div><div class="muted small">${t("fees")}</div></div>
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
        if (disposeLive) { disposeLive(); disposeLive = null; }
        const [cpm, cPhone] = await Promise.all([profilesMap([r.customer_id]), getContact(r.id, r.status)]);
        const cust = cpm[r.customer_id] || {};
        const next = NEXT_STEP[r.status];
        const jt = jobType(r.job_type_id);
        const live = LIVE.includes(r.status);
        if (live) startBroadcast(r.id); else if (S.track.reqId === r.id) stopBroadcast();
        const reviewEnd = r.review_at ? new Date(r.review_at).getTime() + REVIEW_SEC * 1000 : 0;
        S.maps.forEach((m) => m.remove()); S.maps = [];
        render(`
          <div class="row" style="margin-bottom:12px">
            ${backBtn("#/myjobs")}${svcIcon(r.service, "li-ic")}
            <div class="grow"><h3>${esc(jobName(r))}</h3><div class="muted small">${timeAgo(r.created_at)}${qtyText(r) ? " • " + qtyText(r) : ""}</div></div>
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
            ${answersHtml(r)}
            <div style="margin-top:10px">${esc(r.description)}</div>
            ${r.voice_url ? `<audio class="voice" controls preload="none" src="${esc(r.voice_url)}"></audio>` : ""}
            ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
            ${trackStepper(r.status)}
            ${r.repeat_customer ? `<div class="repeat-note">${ic("refresh", "xs")} ${t("repeat_job", { n: num(S.settings.repeat_commission_pct) })}</div>` : ""}
            ${CHAT_OPEN.includes(r.status) ? `${!cPhone ? `<div class="lock-note">${ic("shield", "xs")} ${t("phone_locked_t")}</div>` : ""}<div class="row">
              ${callBtn(cPhone, t("call"))}
              <a class="btn light small grow chat-btn" href="#/chat/${r.id}">${ic("chat", "sm")} ${t("chat")} <span class="dot-n hidden" id="chatN"></span></a>
            </div>` : ""}
          </div>
          ${next ? `<button class="btn ok" id="next">${next === "working" ? ic("pin", "sm") + " " : ""}${t("next_" + next)}</button>` : ""}
          ${r.status === "review" ? `<div class="card center review-wait">
              ${ring(reviewEnd, REVIEW_SEC * 1000, t("review_waiting"))}
              <div class="muted small">${t("review_wait_sub")}</div>
              ${reviewEnd <= Date.now() ? `<button class="btn" id="close">${t("next_done")}</button>` : ""}
            </div>` : ""}
          ${r.status === "done" ? `<div class="card center">${ic("check", "lg")}<h3>${t("job_done")}</h3><div class="muted small">${t("commission_taken", { n: money(r.commission) })}</div>
              <a class="btn light" href="#/receipt/${r.id}">${ic("receipt", "sm")} ${t("view_receipt")}</a></div>` : ""}
          ${checklist(jt).length && r.status !== "done" ? `<div class="card"><div class="row"><div class="li-ic" style="background:#F1F3F6;color:#0B1526">${ic("shieldok")}</div><div class="grow"><h3>${t("inspect_title")}</h3><div class="muted small">${t("inspect_preview_sub")}</div></div></div>${checklistBlock(jt, false)}</div>` : ""}
          ${r.status !== "cancelled" && (r.status !== "done" || matList(r).length) ? materialsCard(r, "tech") : ""}
          ${r.status !== "done" ? suppliersBlock(r.service, false, [r.lat, r.lng], "sup_note_tech") : ""}`);
        bindMaterials(r);
        if ($("#jmap")) disposeLive = mountTechMap(r, live);
        if (CHAT_OPEN.includes(r.status)) chatBadge(r.id);
        if ($("#next")) $("#next").onclick = (e) => run(e.currentTarget, async () => {
          if (next === "review" && !(await confirmBox(t("review_q"), t("review_sub"), t("review_ok")))) return;
          const { error: e2 } = await sb.rpc("update_job_status", { p_request: r.id, p_status: next });
          if (e2) throw e2;
          if (next === "working") stopBroadcast();
          await draw();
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
      if ($("#eta") && rem) $("#eta").innerHTML = `<span class="eta-big">${digits(rem.min)}<small>${t("minutes")}</small></span><span class="muted small">${fmtDist(rem.km)}</span><span class="live-tag">${t("live")}</span>`;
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
          ${r.status === "on_the_way" || r.status === "assigned" ? `<button class="btn ok" id="arr">${ic("pin", "sm")} ${t("next_working")}</button>` : ""}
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
        $("#neta").innerHTML = `${digits(rem.min)} <small>${t("minutes")}</small>`;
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
      const { error: e2 } = await sb.rpc("update_job_status", { p_request: r.id, p_status: "working" });
      if (e2) throw e2;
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
      </div>
      <div class="card">
        <h3>${t("topup")}</h3>
        <div class="guide">${esc(CFG.PAYMENT_INFO)}</div>
        <label>${t("amount")}</label><input id="amt" type="number" inputmode="numeric" />
        <label>${t("method")}</label>
        <div class="seg" id="mth">${["Vodafone Cash", "InstaPay", "Fawry"].map((m, i) => `<button data-m="${m}" class="${i === 0 ? "on" : ""}">${m}</button>`).join("")}</div>
        <label>${t("receipt")}</label><input id="shot" type="file" accept="image/*" />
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
    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const amount = Number($("#amt").value);
      if (!(amount > 0)) throw new Error(t("e_amount"));
      if (!$("#shot").files[0]) throw new Error(t("e_receipt"));
      const path = await upload("private", $("#shot").files[0], "topup");
      const { error } = await sb.from("wallet_tx").insert({ technician_id: p.id, type: "topup", amount, method, screenshot_path: path, status: "pending" });
      if (error) throw error;
      $("#amt").value = ""; $("#shot").value = "";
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
    const rows = await Promise.all(data.map(async (x) => {
      const [f, b] = await Promise.all([signedUrl(x.id_front_path), signedUrl(x.id_back_path)]);
      const flagged = x.rating_count >= 5 && Number(x.rating_avg) < 3;
      return `<div class="card">
        <div class="row top">
          <div class="avatar">${initial(x.full_name)}</div>
          <div class="grow"><h3>${esc(x.full_name)}</h3>
            <div class="muted small" style="direction:ltr;text-align:start">${esc(x.phone)}</div>
            <div class="small">${(x.services || []).map(svcName).join(" • ")} • ${esc(x.area)}</div></div>
          <span class="badge ${x.status === "pending" ? "amber" : x.status === "blocked" ? "red" : "ok"}">${t("t_" + x.status)}</span>
        </div>
        <div class="small" style="margin-top:6px">${stars(x.rating_avg, x.rating_count)} • ${num(x.jobs_count)} ${t("jobs")} • ${t("balance_n", { n: money(x.wallet_balance) })} ${flagged ? `<span class="badge red">${t("low_rating")}</span>` : ""}</div>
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
    const ppl = await profilesMap(data.map((r) => r.reporter_id));
    await Promise.all(Object.keys(ppl).map(async (uid) => { const { data: ph } = await sb.rpc("admin_phone", { p_user: uid }); ppl[uid].phone = ph || ""; }));
    $("#list").innerHTML = data.map((r) => `<div class="card">
      <div class="row between"><h3>${esc((ppl[r.reporter_id] || {}).full_name || "")}</h3><span>${r.kind === "warranty" ? `<span class="badge violet">${t("k_warranty")}</span> ` : ""}<span class="badge ${r.status === "open" ? "amber" : "ok"}">${t(r.status === "open" ? "r_open" : "r_closed")}</span></span></div>
      <div>${esc(r.body)}</div>
      <div class="muted small" style="direction:ltr;text-align:start">${esc((ppl[r.reporter_id] || {}).phone || "")} • ${timeAgo(r.created_at)}</div>
      ${r.status === "open" ? `<button class="btn light small close-r" data-id="${r.id}" style="margin-top:10px">${t("close_report")}</button>` : ""}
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
    render(`<h1>${t("pricing")}</h1>
      <div class="card">
        <label style="margin-top:0">${t("commission_pct")}</label><input id="pct" type="number" value="${st.commission_pct}" />
        <label>${t("discount_pct")}</label><input id="disc" type="number" value="${st.discount_pct}" />
        <label>${t("min_pct")}</label><input id="minp" type="number" value="${st.min_offer_pct}" />
        <label>${t("repeat_pct")}</label><input id="reppct" type="number" value="${st.repeat_commission_pct ?? 5}" />
        <label>${t("referral_reward")}</label><input id="refr" type="number" value="${st.referral_reward ?? 50}" />
        <div class="guide">${t("pricing_example")}</div>
      </div>
      <h2>${t("market_prices")}</h2>
      <div class="muted small" style="margin-bottom:8px">${t("real_avg_note")}</div>
      ${Object.keys(SERVICES).map((k) => `<div class="card"><div class="row" style="margin-bottom:6px">${svcIcon(k, "li-ic")}<h3>${svcName(k)}</h3></div>
        <table>${S.jobTypes.filter((j) => j.service === k).map((j) => {
          const a = avg[j.id]; const m = a ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
          return `<tr>
            <td>${esc(jtName(j))}${j.unit !== "job" ? ` <span class="unit-tag">/${t("u_" + j.unit)}</span>` : ""}<div class="muted small">${m ? t("real_avg", { n: money(m), c: num(a.length) }) : t("no_data")} • ${t("app_n", { n: money(appPrice(Number(j.market_price))) })}</div></td>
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
    $("#save").onclick = (e) => run(e.currentTarget, async () => {
      const { error } = await sb.from("settings").update({
        commission_pct: Number($("#pct").value), discount_pct: Number($("#disc").value), min_offer_pct: Number($("#minp").value), referral_reward: Number($("#refr").value), repeat_commission_pct: Number($("#reppct").value),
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
    const { count: techs } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "technician").eq("status", "approved");
    const { count: custs } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer");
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
    const { data } = await sb.auth.getSession();
    S.session = data.session;
    if (S.session) await Promise.all([loadSettings().catch(console.error), loadSuppliers().catch(console.error)]);
    sb.auth.onAuthStateChange((ev, session) => {
      const was = !!S.session;
      S.session = session;
      setTimeout(async () => {
        if (ev === "SIGNED_OUT") { S.profile = null; stopInbox(); stopBroadcast(); stopSharing(); location.hash = "#/"; router(); }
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
