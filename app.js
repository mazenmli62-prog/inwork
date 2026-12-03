/* =========================================================
   inwork — inDrive-style marketplace for home technicians
   Plain JS + Supabase + Leaflet. No build step.
   ========================================================= */
(function () {
  "use strict";

  const CFG = window.APP_CONFIG;
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "inwork-auth" },
  });

  // ---------------- icons ----------------
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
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
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2z"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    back: '<path d="M9 18l6-6-6-6"/>',
    chev: '<path d="M15 18l-6-6 6-6"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };
  const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24">${P[n] || ""}</svg>`;

  // ---------------- constants ----------------
  const SERVICES = {
    plumbing: { ar: "سباكة", icon: "drop" },
    electrical: { ar: "كهرباء", icon: "bolt" },
    ac: { ar: "تكييف", icon: "snow" },
  };
  const STATUS = {
    open: ["بندور على صنايعي", "amber"],
    assigned: ["تم الاتفاق", "blue"],
    on_the_way: ["في الطريق", "blue"],
    arrived: ["وصل", "blue"],
    working: ["شغال", "blue"],
    done: ["خلص", "ok"],
    cancelled: ["اتلغى", "red"],
  };
  const JOB_FLOW = ["assigned", "on_the_way", "arrived", "working", "done"];
  const FLOW_AR = ["اتفقنا", "في الطريق", "وصل", "شغال", "خلص"];
  const NEXT_STEP = {
    assigned: ["on_the_way", "أنا في الطريق"],
    on_the_way: ["arrived", "وصلت"],
    arrived: ["working", "بدأت الشغل"],
    working: ["done", "خلصت الشغل"],
  };
  const WHEN = { now: "دلوقتي", today: "النهارده", tomorrow: "بكره" };
  const RADIUS_KM = 5;
  const OFFER_TTL_MIN = 10;
  const CAIRO = [30.0444, 31.2357];
  const TILES = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

  const S = {
    session: null, profile: null, jobTypes: [],
    settings: { commission_pct: 10, discount_pct: 10, min_offer_pct: 90 },
    channels: [], timers: [], maps: [], geoWatch: null, lastGeoSave: 0, lastLoc: null,
  };

  // ---------------- helpers ----------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = () => $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n || 0).toLocaleString("ar-EG");
  const money = (n) => `${num(Math.round(Number(n || 0)))} ج`;
  const svcName = (k) => (SERVICES[k] || {}).ar || k;
  const svcIcon = (k, cls = "") => `<div class="${cls} svc-${k}">${ic((SERVICES[k] || {}).icon || "tools")}</div>`;
  const badge = (st) => { const [t, c] = STATUS[st] || [st, ""]; return `<span class="badge ${c}">${t}</span>`; };
  const stars = (avg, n) => `<span class="stars">★</span> ${Number(avg || 0).toFixed(1)} <span class="muted small">(${num(n || 0)})</span>`;
  const initial = (name) => esc((name || "؟").trim().charAt(0));
  const minutesAgo = (d) => (Date.now() - new Date(d).getTime()) / 60000;
  const timeAgo = (d) => {
    const m = Math.floor(minutesAgo(d));
    if (m < 1) return "دلوقتي";
    if (m < 60) return `من ${num(m)} دقيقة`;
    const h = Math.floor(m / 60);
    if (h < 24) return `من ${num(h)} ساعة`;
    return new Date(d).toLocaleDateString("ar-EG");
  };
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

  let toastTimer;
  function toast(msg, isErr = false) {
    const t = $("#toast");
    t.textContent = msg;
    t.className = "toast" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 3500);
  }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); setTimeout(() => { o.frequency.value = 1180; }, 150);
      setTimeout(() => { o.stop(); ctx.close(); }, 320);
      if (navigator.vibrate) navigator.vibrate(200);
    } catch (e) { /* ignore */ }
  }
  function errMsg(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login/i.test(m)) return "كلمة السر غلط";
    if (/already registered|already exists/i.test(m)) return "الرقم ده متسجل قبل كده";
    if (/Password should be/i.test(m)) return "كلمة السر لازم تكون 6 حروف أو أرقام على الأقل";
    if (/duplicate key.*offers/i.test(m)) return "إنت قدمت عرض على الطلب ده قبل كده";
    if (/Failed to fetch|NetworkError/i.test(m)) return "في مشكلة في النت، جرب تاني";
    return m;
  }
  async function run(btn, fn) {
    if (btn) btn.disabled = true;
    try { await fn(); } catch (e) { console.error(e); toast(errMsg(e), true); }
    finally { if (btn) btn.disabled = false; }
  }
  function cleanup() {
    S.channels.forEach((c) => sb.removeChannel(c)); S.channels = [];
    S.timers.forEach((t) => clearInterval(t)); S.timers = [];
    S.maps.forEach((m) => m.remove()); S.maps = [];
    closeModal();
  }
  function every(ms, fn) { S.timers.push(setInterval(fn, ms)); }
  function listen(name, table, filter, cb) {
    const opts = { event: "*", schema: "public", table };
    if (filter) opts.filter = filter;
    const ch = sb.channel(name + "-" + Math.random().toString(36).slice(2)).on("postgres_changes", opts, cb).subscribe();
    S.channels.push(ch);
  }

  // modal (bottom sheet dialog)
  function openModal(html, onBind) {
    const root = $("#modal-root");
    root.innerHTML = `<div class="modal-bg"><div class="modal"><div class="grab" style="width:44px;height:5px;border-radius:3px;background:#D5D8DE;margin:0 auto 14px"></div>${html}</div></div>`;
    $(".modal-bg", root).onclick = (e) => { if (e.target.classList.contains("modal-bg")) closeModal(); };
    if (onBind) onBind($(".modal", root));
  }
  function closeModal() { const r = $("#modal-root"); if (r) r.innerHTML = ""; }
  function askNumber(title, sub, initialVal, okText) {
    return new Promise((resolve) => {
      openModal(`<h3>${esc(title)}</h3><div class="muted">${esc(sub || "")}</div>
        <input id="m-num" class="input-big" type="number" inputmode="numeric" value="${initialVal ?? ""}" style="margin-top:12px" />
        <button class="btn" id="m-ok">${esc(okText || "تمام")}</button><button class="btn link" id="m-no">إلغاء</button>`, (m) => {
        $("#m-ok", m).onclick = () => { const v = Number($("#m-num", m).value); closeModal(); resolve(v > 0 ? v : null); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(null); };
        setTimeout(() => $("#m-num", m).focus(), 50);
      });
    });
  }
  function askText(title, placeholder, okText) {
    return new Promise((resolve) => {
      openModal(`<h3>${esc(title)}</h3><textarea id="m-txt" placeholder="${esc(placeholder || "")}" style="margin-top:10px"></textarea>
        <button class="btn" id="m-ok">${esc(okText || "إرسال")}</button><button class="btn link" id="m-no">إلغاء</button>`, (m) => {
        $("#m-ok", m).onclick = () => { const v = $("#m-txt", m).value.trim(); closeModal(); resolve(v || null); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(null); };
      });
    });
  }
  function confirmBox(title, sub, okText, danger) {
    return new Promise((resolve) => {
      openModal(`<h3>${esc(title)}</h3><div class="muted">${esc(sub || "")}</div>
        <button class="btn ${danger ? "red" : ""}" id="m-ok">${esc(okText || "تأكيد")}</button><button class="btn link" id="m-no">رجوع</button>`, (m) => {
        $("#m-ok", m).onclick = () => { closeModal(); resolve(true); };
        $("#m-no", m).onclick = () => { closeModal(); resolve(false); };
      });
    });
  }

  // image -> compressed jpeg blob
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
  async function upload(bucket, file, name) {
    const blob = await compress(file);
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

  // maps
  function makeMap(el, center, zoom = 14, opts = {}) {
    const m = L.map(el, { zoomControl: false, attributionControl: true, ...opts }).setView(center, zoom);
    L.tileLayer(TILES, { maxZoom: 19, subdomains: "abcd", attribution: "© OpenStreetMap © CARTO" }).addTo(m);
    S.maps.push(m);
    setTimeout(() => m.invalidateSize(), 200);
    return m;
  }
  const pinIcon = (iconName, color) => L.divIcon({
    html: `<div class="map-pin-ic" style="background:${color}">${ic(iconName)}</div>`,
    className: "", iconSize: [40, 40], iconAnchor: [20, 20],
  });

  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("الموبايل مش بيدعم تحديد الموقع"));
      navigator.geolocation.getCurrentPosition(
        (p) => { S.lastLoc = [p.coords.latitude, p.coords.longitude]; resolve(S.lastLoc); },
        () => reject(new Error("مقدرناش نحدد موقعك. اتأكد إن الـ GPS شغال وإنك سمحت للموقع")),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  }

  // technician location sharing
  function startSharing() {
    if (S.geoWatch != null || !navigator.geolocation) return;
    S.geoWatch = navigator.geolocation.watchPosition(async (p) => {
      if (Date.now() - S.lastGeoSave < 20000) return;
      S.lastGeoSave = Date.now();
      S.profile.lat = p.coords.latitude; S.profile.lng = p.coords.longitude;
      await sb.from("profiles").update({ lat: S.profile.lat, lng: S.profile.lng, online: true }).eq("id", S.profile.id);
    }, () => {}, { enableHighAccuracy: true, maximumAge: 15000 });
  }
  function stopSharing() {
    if (S.geoWatch != null) navigator.geolocation.clearWatch(S.geoWatch);
    S.geoWatch = null;
  }

  // ---------------- data ----------------
  async function loadProfile() {
    const { data, error } = await sb.from("profiles").select("*").eq("id", S.session.user.id).single();
    if (error) throw error;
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
  const jobType = (id) => (S.jobTypes || []).find((j) => j.id === id);
  const jobName = (r) => (jobType(r.job_type_id) || {}).name_ar || "";
  const appPrice = (market) => Math.round(market * (1 - S.settings.discount_pct / 100));
  const floorPrice = (ap) => Math.ceil(ap * S.settings.min_offer_pct / 100);
  async function profilesMap(ids) {
    ids = [...new Set(ids.filter(Boolean))];
    if (!ids.length) return {};
    const { data } = await sb.from("profiles").select("id,full_name,phone,rating_avg,rating_count,jobs_count,lat,lng,avatar_url").in("id", ids);
    const map = {};
    (data || []).forEach((p) => (map[p.id] = p));
    return map;
  }

  // ---------------- layout ----------------
  function setNav() {
    const nav = $("#bottom-nav");
    const top = $("#top-right");
    if (!S.profile || (S.profile.role === "technician" && S.profile.status !== "approved")) {
      nav.classList.add("hidden"); top.innerHTML = ""; return;
    }
    const r = S.profile.role;
    let items = [];
    if (r === "customer") items = [["#/", "home", "الرئيسية"], ["#/my", "list", "طلباتي"], ["#/profile", "user", "حسابي"]];
    if (r === "technician") items = [["#/", "radar", "الطلبات"], ["#/myjobs", "tools", "شغلاناتي"], ["#/wallet", "wallet", "رصيدي"], ["#/profile", "user", "حسابي"]];
    if (r === "admin") items = [["#/admin/techs", "workers", "الصنايعية"], ["#/admin/topups", "cash", "الشحن"], ["#/admin/requests", "list", "الطلبات"], ["#/admin/more", "more", "المزيد"]];
    const h = location.hash || "#/";
    const isOn = (href) => href === "#/" ? (h === "#/" || h === "") : h.startsWith(href);
    nav.innerHTML = items.map(([href, i, t]) => `<a href="${href}" class="${isOn(href) ? "on" : ""}">${ic(i)}${t}</a>`).join("");
    nav.classList.remove("hidden");
    top.innerHTML = r === "technician" ? `<a href="#/wallet" class="top-pill">${ic("wallet", "sm")} ${money(S.profile.wallet_balance)}</a>` : "";
  }
  function render(html, flush = false) {
    app().classList.toggle("flush", flush);
    app().innerHTML = html;
    window.scrollTo(0, 0);
  }

  // ---------------- router ----------------
  async function router() {
    cleanup();
    const h = (location.hash || "#/").slice(1);
    const parts = h.split("/").filter(Boolean);
    try {
      if (!S.session) { setNav(); return viewAuth(); }
      if (!S.profile) await loadProfile();
      setNav();
      const role = S.profile.role;
      if (parts[0] === "profile") return viewProfile();
      if (role === "customer") {
        if (parts[0] === "new" && parts[1]) return viewNewRequest(parts[1]);
        if (parts[0] === "req" && parts[1]) return viewCustomerRequest(parts[1]);
        if (parts[0] === "my") return viewMyRequests();
        return viewCustomerHome();
      }
      if (role === "technician") {
        if (!S.profile.services.length || !S.profile.id_front_path) return viewTechOnboarding();
        if (S.profile.status !== "approved") return viewTechPending();
        if (parts[0] === "myjobs") return viewTechJobs();
        if (parts[0] === "job" && parts[1]) return viewTechJob(parts[1]);
        if (parts[0] === "wallet") return viewWallet();
        return viewTechHome();
      }
      if (role === "admin") return viewAdmin(parts[1] || "techs");
    } catch (e) {
      console.error(e);
      render(`<div class="card center">${ic("alert", "lg")}<h3 style="margin-top:8px">حصلت مشكلة</h3><div class="muted">${esc(errMsg(e))}</div><button class="btn light" onclick="location.reload()">جرب تاني</button></div>`);
    }
  }

  // ======================= AUTH (phone-first, one time) =======================
  function viewAuth() {
    let role = "customer";
    let phone = "";
    const hero = (title, sub) => `<div class="auth-hero"><h1>${title}</h1><p>${sub}</p></div>`;

    const stepPhone = () => {
      render(`
        ${hero(role === "customer" ? "صنايعي أمين<br/>بسعر أوفر من السوق" : "اشتغل معانا<br/>وجيبلك شغل كل يوم",
          role === "customer" ? "اكتب مشكلتك واعرض سعرك، والصنايعية القريبين يبعتولك عروضهم." : "استقبل طلبات من زباين قريبين منك، وانت اللي تحدد سعرك.")}
        <div class="card auth-card">
          <h3>رقم موبايلك</h3>
          <div class="muted small" style="margin-bottom:12px">هتسجل مرة واحدة بس، وبعد كده التطبيق هيفتح على طول.</div>
          <div class="phone-field"><span>+20</span><input id="ph" type="tel" inputmode="numeric" placeholder="10 1234 5678" value="${esc(phone)}" autocomplete="tel" /></div>
          <button class="btn dark" id="go">متابعة</button>
        </div>
        <button class="btn link" id="switch">${role === "customer" ? "إنت صنايعي؟ سجّل كفني" : "عايز تطلب صنايعي؟ ادخل كزبون"}</button>`);
      $("#ph").focus();
      $("#switch").onclick = () => { role = role === "customer" ? "technician" : "customer"; stepPhone(); };
      const go = (e) => run($("#go"), async () => {
        phone = normPhone($("#ph").value);
        if (!/^01\d{9}$/.test(phone)) throw new Error("اكتب رقم موبايل مصري صحيح");
        const { data: exists, error } = await sb.rpc("phone_exists", { p_phone: phone });
        if (error) throw error;
        exists ? stepLogin() : stepRegister();
      });
      $("#go").onclick = go;
      $("#ph").onkeydown = (e) => { if (e.key === "Enter") go(); };
    };

    const stepLogin = () => {
      render(`
        ${hero("أهلاً بيك تاني 👋", `<span style="direction:ltr;display:inline-block">${esc(phone)}</span>`)}
        <div class="card auth-card">
          <button class="back" id="back">${ic("back", "sm")} تغيير الرقم</button>
          <label>كلمة السر</label>
          <input id="pw" type="password" autocomplete="current-password" />
          <button class="btn dark" id="go">دخول</button>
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
      render(`
        ${hero("أول مرة معانا؟", "خطوة واحدة وتبدأ")}
        <div class="card auth-card">
          <button class="back" id="back">${ic("back", "sm")} تغيير الرقم</button>
          <div class="muted small" style="direction:ltr;text-align:right">${esc(phone)}</div>
          <label>اسمك</label><input id="nm" autocomplete="name" />
          <label>اعمل كلمة سر (6 على الأقل)</label><input id="pw" type="password" autocomplete="new-password" />
          <button class="btn dark" id="go">${role === "customer" ? "يلا نبدأ" : "التالي"}</button>
          <div class="muted small center" style="margin-top:10px">بالتسجيل إنت موافق على شروط استخدام inwork</div>
        </div>`);
      $("#nm").focus();
      $("#back").onclick = stepPhone;
      $("#go").onclick = () => run($("#go"), async () => {
        const full_name = $("#nm").value.trim();
        const password = $("#pw").value;
        if (!full_name) throw new Error("اكتب اسمك");
        if (password.length < 6) throw new Error("كلمة السر لازم 6 على الأقل");
        const { data, error } = await sb.auth.signUp({
          email: phoneToEmail(phone), password, options: { data: { role, full_name, phone } },
        });
        if (error) throw error;
        if (!data.session) throw new Error("محتاج تفعيل الحساب. كلم الدعم");
        toast(`أهلاً ${full_name.split(" ")[0]} 👋`);
      });
    };

    stepPhone();
  }

  // ======================= PROFILE =======================
  function viewProfile() {
    const p = S.profile;
    const roleAr = { customer: "زبون", technician: "صنايعي", admin: "أدمن" }[p.role];
    render(`
      <div class="card row">
        <div class="avatar lg">${initial(p.full_name)}</div>
        <div class="grow">
          <h3>${esc(p.full_name)}</h3>
          <div class="muted small" style="direction:ltr;text-align:right">${esc(p.phone)}</div>
          <span class="badge">${roleAr}</span>
        </div>
      </div>
      ${p.role === "technician" ? `<div class="card row between"><div>${stars(p.rating_avg, p.rating_count)}</div><div class="muted">${num(p.jobs_count)} شغلانة</div></div>` : ""}
      <div class="card">
        <label style="margin-top:0">الاسم</label><input id="nm" value="${esc(p.full_name)}" />
        ${p.role === "technician" ? `<label>المنطقة</label><input id="area" value="${esc(p.area)}" />` : ""}
        <button class="btn light" id="save">حفظ</button>
      </div>
      <div class="card flat row">${ic("shield")}<div class="muted small">بياناتك محمية، ورقمك مبيظهرش غير للطرف التاني بعد الاتفاق.</div></div>
      <button class="btn ghost" id="out">${ic("logout", "sm")} تسجيل خروج</button>`);
    $("#save").onclick = (e) => run(e.currentTarget, async () => {
      const upd = { full_name: $("#nm").value.trim() };
      if ($("#area")) upd.area = $("#area").value.trim();
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(S.profile, upd);
      toast("اتحفظ ✅");
    });
    $("#out").onclick = async () => {
      if (!(await confirmBox("تسجيل خروج؟", "هتحتاج تكتب رقمك وكلمة السر تاني.", "خروج", true))) return;
      stopSharing(); await sb.auth.signOut();
    };
  }

  // ======================= CUSTOMER =======================
  async function viewCustomerHome() {
    render(`
      <div id="hmap" class="map-full"></div>
      <div class="sheet floating" id="hsheet">
        <div class="grab"></div>
        <div class="row between">
          <h3 style="font-size:19px">أهلاً ${esc(S.profile.full_name.split(" ")[0])}، محتاج إيه؟</h3>
        </div>
        <div class="tiles" style="margin-top:12px">
          ${Object.keys(SERVICES).map((k) => `<a class="tile" href="#/new/${k}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></a>`).join("")}
        </div>
        <div id="active"></div>
        <div class="save center" style="display:flex;justify-content:center;margin-top:12px">${ic("check", "sm")} أسعارنا أقل من متوسط السوق</div>
      </div>`, true);
    const center = S.lastLoc || CAIRO;
    const map = makeMap($("#hmap"), center, S.lastLoc ? 15 : 12);
    let me = null;
    const showMe = (loc) => {
      if (me) me.setLatLng(loc); else me = L.marker(loc, { icon: pinIcon("user", "#0E1726") }).addTo(map);
      map.setView(loc, 15);
    };
    if (S.lastLoc) showMe(S.lastLoc);
    getPosition().then(showMe).catch(() => {});

    const { data } = await sb.from("requests").select("*").eq("customer_id", S.profile.id)
      .in("status", ["open", "assigned", "on_the_way", "arrived", "working"]).order("created_at", { ascending: false }).limit(3);
    if (data && data.length && $("#active")) {
      $("#active").innerHTML = `<div class="divider"></div>` + data.map((r) => `
        <a class="list-item" href="#/req/${r.id}" style="margin-bottom:10px">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow"><b>${esc(jobName(r) || svcName(r.service))}</b><div>${badge(r.status)}</div></div>
          ${ic("chev")}
        </a>`).join("");
    }
  }

  async function viewMyRequests() {
    render(`<h1>طلباتي</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      $("#list").innerHTML = (data || []).length ? data.map((r) => `
        <a class="card click list-item" href="#/req/${r.id}">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow">
            <div class="row between"><b>${esc(jobName(r) || svcName(r.service))}</b>${badge(r.status)}</div>
            <div class="row between"><span class="muted small">${timeAgo(r.created_at)}</span><b>${money(r.final_price || r.offered_price)}</b></div>
          </div>
        </a>`).join("") : `<div class="empty">${ic("list")}<div>لسه معملتش طلبات</div><a class="btn" href="#/">اطلب صنايعي</a></div>`;
    };
    await draw();
    listen("myreq", "requests", `customer_id=eq.${S.profile.id}`, () => draw().catch(console.error));
  }

  function viewNewRequest(service) {
    if (!SERVICES[service]) { location.hash = "#/"; return; }
    let jt = null, price = 0, when = "now";
    const files = [];
    const jobs = S.jobTypes.filter((j) => j.service === service && j.active);
    render(`
      <div class="map-top"><div id="nmap" style="height:100%"></div>
        <div class="center-pin"><svg viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6" fill="#fff" stroke="none"/></svg></div>
        <button class="locate-btn" id="me" aria-label="موقعي">${ic("locate")}</button>
      </div>
      <div class="sheet">
        <div class="grab"></div>
        <div class="row" style="margin-bottom:6px">
          <a href="#/" class="icon-btn" aria-label="رجوع">${ic("back")}</a>
          ${svcIcon(service, "li-ic")}<h3 class="grow" style="font-size:19px">${svcName(service)}</h3>
        </div>
        <div class="muted small">حرّك الخريطة لحد ما الدبوس يبقى على مكانك بالظبط</div>

        <label>نوع الشغلانة</label>
        <div class="chips" id="jobs">${jobs.map((j) => `<button class="chip" data-j="${j.id}">${esc(j.name_ar)}</button>`).join("")}</div>

        <div class="card" id="priceCard" style="margin-top:14px;display:none">
          <div class="row between"><span class="muted">متوسط سعر السوق</span><span class="strike" id="mk"></span></div>
          <div class="center" style="margin-top:8px"><div class="muted small">اعرض سعرك للمصنعية</div></div>
          <div class="stepper"><button id="minus">−</button><div class="val" id="pv"></div><button id="plus">+</button></div>
          <div class="center" style="margin-top:6px"><span class="save" id="sv"></span></div>
          <div class="muted small center" id="ph2" style="margin-top:4px"></div>
        </div>

        <label>اوصف المشكلة</label>
        <textarea id="desc" placeholder="مثلاً: الحنفية في المطبخ بتنقط ومحتاجة تتغير"></textarea>
        <div class="photos" id="prev"><label class="photo-add" for="phf" style="margin:0">${ic("camera")}</label></div>
        <input id="phf" type="file" accept="image/*" multiple class="hidden" />

        <label>العنوان بالتفصيل</label>
        <input id="addr" placeholder="الشارع، رقم العمارة، الدور، الشقة" />

        <label>إمتى؟</label>
        <div class="seg" id="when">${Object.entries(WHEN).map(([k, v]) => `<button data-w="${k}" class="${k === when ? "on" : ""}">${v}</button>`).join("")}</div>

        <div class="muted small" style="margin-top:12px">قطع الغيار بتتحسب لوحدها بالفاتورة.</div>
        <button class="btn" id="send">اطلب صنايعي</button>
      </div>`, true);

    const map = makeMap($("#nmap"), S.lastLoc || CAIRO, S.lastLoc ? 17 : 12);
    const center = () => { const c = map.getCenter(); return [c.lat, c.lng]; };
    let located = !!S.lastLoc;
    const locate = (silent) => getPosition().then((l) => { located = true; map.setView(l, 17); }).catch((e) => { if (!silent) toast(errMsg(e), true); });
    $("#me").onclick = () => locate(false);
    if (!S.lastLoc) locate(true);
    map.on("movestart", () => { located = true; });

    const showPrice = () => {
      if (!jt) return;
      const mk = Number(jt.market_price), ap = appPrice(mk), fl = floorPrice(ap);
      price = Math.min(Math.max(price || ap, fl), mk);
      $("#priceCard").style.display = "";
      $("#mk").textContent = money(mk);
      $("#pv").innerHTML = `${num(price)}<small>ج</small>`;
      $("#sv").innerHTML = mk > price ? `${ic("check", "sm")} هتوفر ${money(mk - price)} عن السوق` : "";
      $("#ph2").textContent = `السعر المقترح ${money(ap)} • من ${money(fl)} لـ ${money(mk)}`;
      $("#minus").disabled = price <= fl; $("#plus").disabled = price >= mk;
    };
    $$("#jobs .chip").forEach((b) => (b.onclick = () => {
      jt = jobType(Number(b.dataset.j)); price = 0;
      $$("#jobs .chip").forEach((x) => x.classList.toggle("on", x === b));
      showPrice();
    }));
    $("#minus").onclick = () => { price -= 10; showPrice(); };
    $("#plus").onclick = () => { price += 10; showPrice(); };
    $$("#when button").forEach((b) => (b.onclick = () => {
      when = b.dataset.w; $$("#when button").forEach((x) => x.classList.toggle("on", x === b));
    }));
    $("#phf").onchange = () => {
      files.length = 0;
      Array.from($("#phf").files).slice(0, 3).forEach((f) => files.push(f));
      $("#prev").innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" />`).join("") +
        `<label class="photo-add" for="phf" style="margin:0">${ic("camera")}</label>`;
    };

    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const description = $("#desc").value.trim();
      if (!jt) throw new Error("اختار نوع الشغلانة");
      if (!description) throw new Error("اوصف المشكلة في كلمتين");
      if (!located) throw new Error("حدد مكانك على الخريطة");
      if (!$("#addr").value.trim()) throw new Error("اكتب العنوان بالتفصيل");
      const loc = center();
      const btn = $("#send");
      btn.textContent = "جاري الإرسال...";
      const photos = [];
      for (let i = 0; i < files.length; i++) photos.push(publicUrl(await upload("photos", files[i], "p" + i)));
      const { data, error } = await sb.from("requests").insert({
        customer_id: S.profile.id, service, job_type_id: jt.id, description, photos,
        lat: loc[0], lng: loc[1], address: $("#addr").value.trim(),
        when_text: when, offered_price: price,
      }).select().single();
      if (error) { btn.textContent = "اطلب صنايعي"; throw error; }
      location.hash = "#/req/" + data.id;
    });
  }

  async function viewCustomerRequest(id) {
    render(`<div class="loading"><div class="spinner"></div></div>`);
    let lastOfferCount = -1;
    let techMarker = null, map = null, techId = null;

    const draw = async () => {
      const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
      if (error) throw error;
      S.maps.forEach((m) => m.remove()); S.maps = []; techMarker = null; map = null; techId = r.technician_id;

      const head = `
        <div class="row" style="margin-bottom:12px">
          <a href="#/my" class="icon-btn">${ic("back")}</a>
          ${svcIcon(r.service, "li-ic")}
          <div class="grow"><h3>${esc(jobName(r) || svcName(r.service))}</h3><div class="muted small">${timeAgo(r.created_at)} • ${WHEN[r.when_text] || ""}</div></div>
          ${badge(r.status)}
        </div>`;

      if (r.status === "open") {
        const { data: offers } = await sb.from("offers").select("*").eq("request_id", id).eq("status", "pending").order("price");
        const fresh = (offers || []).filter((o) => minutesAgo(o.updated_at) < OFFER_TTL_MIN);
        if (lastOfferCount >= 0 && fresh.length > lastOfferCount) { beep(); toast("وصلك عرض جديد 🔔"); }
        lastOfferCount = fresh.length;
        const techs = await profilesMap(fresh.map((o) => o.technician_id));
        const room = r.market_price ? Number(r.market_price) - Number(r.offered_price) : 100;
        let body = head;
        if (!fresh.length) {
          body += `
            <div class="card center">
              <div class="radar"><span></span><span></span><span></span><div class="core">${ic((SERVICES[r.service] || {}).icon || "tools")}</div></div>
              <h3>بندور على صنايعية قريبين</h3>
              <div class="muted small">العروض هتظهر هنا أول ما توصل</div>
              <div class="divider"></div>
              <div class="row between"><span class="muted">سعرك</span><span class="price brand">${money(r.offered_price)}</span></div>
              ${r.market_price ? `<div class="row between"><span class="muted small">سعر السوق</span><span class="strike small">${money(r.market_price)}</span></div>` : ""}
              ${minutesAgo(r.created_at) > 3 && room > 0 ? `
                <div class="muted small" style="margin-top:12px">زوّد سعرك شوية عشان تجيلك عروض أسرع</div>
                <div class="row" style="justify-content:center;margin-top:8px">
                  ${[10, 20, 50].filter((n) => n <= room).map((n) => `<button class="btn light small raise" data-n="${n}">+${num(n)}</button>`).join("")}
                </div>` : ""}
            </div>`;
        } else {
          body += `<div class="row between" style="margin-bottom:8px"><h2 style="margin:0">${num(fresh.length)} عرض</h2><span class="muted small">سعرك ${money(r.offered_price)}</span></div>`;
          body += fresh.map((o) => {
            const t = techs[o.technician_id] || {};
            const left = Math.max(0, OFFER_TTL_MIN - minutesAgo(o.updated_at));
            const save = r.market_price ? Number(r.market_price) - Number(o.price) : 0;
            return `<div class="card offer">
              <div class="row top">
                <div class="avatar">${initial(t.full_name)}</div>
                <div class="grow">
                  <h3>${esc(t.full_name || "صنايعي")}</h3>
                  <div class="small">${stars(t.rating_avg, t.rating_count)} • ${num(t.jobs_count || 0)} شغلانة</div>
                  <div class="muted small">${ic("clock", "sm")} يوصل خلال ${num(o.eta_minutes)} دقيقة</div>
                </div>
                <div style="text-align:left"><div class="price">${money(o.price)}</div>${save > 0 ? `<div class="save small">وفرت ${money(save)}</div>` : ""}</div>
              </div>
              ${o.customer_counter ? `<div class="guide">عرضت عليه ${money(o.customer_counter)} — مستنيين رده</div>` : ""}
              <div class="row" style="margin-top:12px">
                <button class="btn ok small grow accept" data-id="${o.id}" data-p="${o.price}" data-n="${esc(t.full_name || "")}">قبول</button>
                ${o.rounds < 2 ? `<button class="btn ghost small counter" data-id="${o.id}" data-p="${o.price}">سعر تاني</button>` : ""}
              </div>
              <div class="timer" style="width:${(left / OFFER_TTL_MIN) * 100}%"></div>
            </div>`;
          }).join("");
        }
        body += `<button class="btn link" id="cancel">إلغاء الطلب</button>`;
        render(body);
      } else if (r.status !== "cancelled") {
        const t = (await profilesMap([r.technician_id]))[r.technician_id] || {};
        const idx = JOB_FLOW.indexOf(r.status);
        const live = ["assigned", "on_the_way", "arrived"].includes(r.status);
        let body = head + `
          ${live ? `<div id="tmap" class="map" style="margin-bottom:12px"></div>` : ""}
          <div class="card">
            <div class="row top">
              <div class="avatar lg">${initial(t.full_name)}</div>
              <div class="grow"><h3>${esc(t.full_name || "الصنايعي")}</h3><div class="small">${stars(t.rating_avg, t.rating_count)} • ${num(t.jobs_count || 0)} شغلانة</div></div>
              <div style="text-align:left"><div class="price">${money(r.final_price)}</div>
                ${r.market_price && Number(r.market_price) > Number(r.final_price) ? `<div class="save small">وفرت ${money(Number(r.market_price) - Number(r.final_price))}</div>` : ""}</div>
            </div>
            <div class="track"><div class="bar" style="width:calc(${(idx / 4) * 100}% - ${idx === 4 ? 24 : 0}px)"></div>
              ${FLOW_AR.map((s, i) => `<div class="st ${i <= idx ? "on" : ""}"><div class="dot">${i <= idx ? ic("check") : ""}</div>${s}</div>`).join("")}
            </div>
            ${r.status !== "done" ? `<a class="btn dark" href="tel:${esc(t.phone)}">${ic("phone", "sm")} اتصل بالصنايعي</a>` : ""}
          </div>`;
        if (r.status === "done") {
          const { data: rt } = await sb.from("ratings").select("*").eq("request_id", id).maybeSingle();
          body += rt
            ? `<div class="card center"><div class="stars" style="font-size:24px">${"★".repeat(rt.stars)}</div><div class="muted">${esc(rt.comment)}</div></div>`
            : `<div class="card center"><h3>الشغل كان عامل إيه؟</h3>
                <div class="big-stars" id="st">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}">${ic("star")}</button>`).join("")}</div>
                <textarea id="cm" placeholder="رأيك (اختياري)"></textarea>
                <button class="btn" id="rate">إرسال التقييم</button></div>`;
        }
        body += `<div class="card flat row"><div class="grow small muted">📍 ${esc(r.address)}</div></div>
          <button class="btn link" id="report">${ic("alert", "sm")} عندي مشكلة في الطلب ده</button>`;
        render(body);
        if (live && $("#tmap")) {
          map = makeMap($("#tmap"), [r.lat, r.lng], 14);
          L.marker([r.lat, r.lng], { icon: pinIcon("home", "#0E1726") }).addTo(map);
          if (t.lat) {
            techMarker = L.marker([t.lat, t.lng], { icon: pinIcon("tools", "#FF7A1A") }).addTo(map);
            map.fitBounds([[r.lat, r.lng], [t.lat, t.lng]], { padding: [40, 40] });
          }
        }
      } else {
        render(head + `<div class="card empty">${ic("close")}<div>الطلب ده اتلغى</div><a class="btn" href="#/">اطلب تاني</a></div>`);
      }
      bind(r);
    };

    const bind = (r) => {
      $$(".accept").forEach((b) => (b.onclick = () => run(b, async () => {
        if (!(await confirmBox(`تقبل عرض ${b.dataset.n}؟`, `هتدفعله ${money(b.dataset.p)} للمصنعية بعد ما يخلص.`, "قبول العرض"))) return;
        const { error } = await sb.rpc("accept_offer", { p_offer: b.dataset.id });
        if (error) throw error;
        toast("تمام! الصنايعي جايلك ✅");
        await draw();
      })));
      $$(".counter").forEach((b) => (b.onclick = () => run(b, async () => {
        const v = await askNumber("اعرض سعر تاني", "الصنايعي هيوافق أو يرفض", Math.round(Number(b.dataset.p) * 0.95), "ابعت السعر");
        if (!v) return;
        const { error } = await sb.rpc("counter_offer", { p_offer: b.dataset.id, p_price: v });
        if (error) throw error;
        toast("اتبعت للصنايعي");
        await draw();
      })));
      $$(".raise").forEach((b) => (b.onclick = () => run(b, async () => {
        const { error } = await sb.from("requests").update({ offered_price: Number(r.offered_price) + Number(b.dataset.n) }).eq("id", r.id);
        if (error) throw error;
        toast("سعرك اتزود ✅");
        await draw();
      })));
      if ($("#cancel")) $("#cancel").onclick = (e) => run(e.currentTarget, async () => {
        if (!(await confirmBox("إلغاء الطلب؟", "الصنايعية مش هيشوفوا طلبك تاني.", "إلغاء الطلب", true))) return;
        const { error } = await sb.from("requests").update({ status: "cancelled" }).eq("id", r.id);
        if (error) throw error;
        await draw();
      });
      let chosen = 0;
      $$("#st button").forEach((b) => (b.onclick = () => {
        chosen = Number(b.dataset.n);
        $$("#st button").forEach((x) => x.classList.toggle("on", Number(x.dataset.n) <= chosen));
      }));
      if ($("#rate")) $("#rate").onclick = (e) => run(e.currentTarget, async () => {
        if (!chosen) throw new Error("اختار عدد النجوم");
        const { error } = await sb.rpc("rate_job", { p_request: r.id, p_stars: chosen, p_comment: $("#cm").value });
        if (error) throw error;
        toast("شكراً على تقييمك 🙏");
        await draw();
      });
      if ($("#report")) $("#report").onclick = (e) => run(e.currentTarget, async () => {
        const body = await askText("إيه المشكلة؟", "اكتب اللي حصل وهنتواصل معاك");
        if (!body) return;
        const { error } = await sb.from("reports").insert({ request_id: r.id, reporter_id: S.profile.id, body });
        if (error) throw error;
        toast("وصلتنا الشكوى، هنتواصل معاك ✅");
      });
    };

    await draw();
    listen("offers", "offers", `request_id=eq.${id}`, () => draw().catch(console.error));
    listen("req", "requests", `id=eq.${id}`, () => draw().catch(console.error));
    listen("techpos", "profiles", null, (p) => {
      const n = p.new;
      if (!n || n.id !== techId || n.lat == null || !map) return;
      if (techMarker) techMarker.setLatLng([n.lat, n.lng]);
      else techMarker = L.marker([n.lat, n.lng], { icon: pinIcon("tools", "#FF7A1A") }).addTo(map);
    });
    every(30000, () => draw().catch(console.error));
  }

  // ======================= TECHNICIAN =======================
  function viewTechOnboarding() {
    const p = S.profile;
    const chosen = new Set(p.services || []);
    render(`
      <h1>كمّل بياناتك كصنايعي</h1>
      <div class="muted" style="margin-bottom:12px">مرة واحدة بس، عشان الزباين يثقوا فيك.</div>
      <div class="card">
        <label style="margin-top:0">شغلتك إيه؟</label>
        <div class="tiles" id="svcs">${Object.keys(SERVICES).map((k) => `<div class="tile ${chosen.has(k) ? "on" : ""}" data-s="${k}" style="${chosen.has(k) ? "border-color:#0E1726" : ""}">${svcIcon(k, "tile-ic")}<span>${svcName(k)}</span></div>`).join("")}</div>
        <label>المنطقة اللي بتشتغل فيها</label><input id="area" placeholder="مثلاً: مدينة نصر" value="${esc(p.area)}" />
        <label>صورة البطاقة (وش)</label><input id="idf" type="file" accept="image/*" />
        <label>صورة البطاقة (ضهر)</label><input id="idb" type="file" accept="image/*" />
        <div class="card flat row" style="margin-top:12px">${ic("shield")}<div class="muted small">صور البطاقة بيشوفها فريق المراجعة بس.</div></div>
        <button class="btn" id="go">إرسال للمراجعة</button>
      </div>`);
    $$("#svcs .tile").forEach((b) => (b.onclick = () => {
      const k = b.dataset.s;
      chosen.has(k) ? chosen.delete(k) : chosen.add(k);
      b.style.borderColor = chosen.has(k) ? "#0E1726" : "transparent";
    }));
    $("#go").onclick = (e) => run(e.currentTarget, async () => {
      if (!chosen.size) throw new Error("اختار شغلتك");
      if (!$("#area").value.trim()) throw new Error("اكتب منطقتك");
      if (!$("#idf").files[0] || !$("#idb").files[0]) throw new Error("ارفع صورة البطاقة الوش والضهر");
      const f = await upload("private", $("#idf").files[0], "id_front");
      const b = await upload("private", $("#idb").files[0], "id_back");
      const upd = { services: [...chosen], area: $("#area").value.trim(), id_front_path: f, id_back_path: b };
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
        <h3>${blocked ? "حسابك موقوف" : "حسابك تحت المراجعة"}</h3>
        <div class="muted">${blocked ? "تواصل معانا لو فيه سوء فهم." : "بنراجع بياناتك وصور البطاقة، وهنفعّل حسابك قريب. هتلاقي الصفحة دي اتغيرت لوحدها أول ما يتفعّل."}</div>
      </div>
      <button class="btn ghost" id="out">${ic("logout", "sm")} تسجيل خروج</button>`);
    $("#out").onclick = async () => { await sb.auth.signOut(); };
    listen("me", "profiles", `id=eq.${p.id}`, (x) => {
      if (x.new && x.new.status === "approved") { Object.assign(S.profile, x.new); toast("حسابك اتفعّل 🎉"); router(); }
    });
  }

  async function viewTechHome() {
    const p = S.profile;
    const online = localStorage.getItem("online") === "1";
    if (online) startSharing();
    render(`
      <div class="card">
        <label class="switch" style="margin:0">
          <span class="toggle"><input type="checkbox" id="on" ${online ? "checked" : ""}/><i></i></span>
          <div class="grow"><b>${online ? "متاح للشغل" : "مش متاح"}</b><div class="muted small">${online ? `بتستقبل طلبات في دايرة ${num(RADIUS_KM)} كم` : "شغّل عشان تستقبل طلبات"}</div></div>
        </label>
      </div>
      <h2>طلبات قريبة منك</h2>
      <div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    $("#on").onchange = async (e) => {
      const v = e.target.checked;
      localStorage.setItem("online", v ? "1" : "0");
      if (v) {
        try { const [a, o] = await getPosition(); S.profile.lat = a; S.profile.lng = o; await sb.from("profiles").update({ lat: a, lng: o, online: true }).eq("id", p.id); }
        catch (err) { toast(errMsg(err), true); }
        startSharing();
      } else {
        stopSharing();
        await sb.from("profiles").update({ online: false }).eq("id", p.id);
      }
      router();
    };

    let known = null;
    const draw = async () => {
      const [{ data: reqs }, { data: mine }, { data: me }] = await Promise.all([
        sb.from("requests").select("*").eq("status", "open").in("service", p.services.length ? p.services : ["none"]).order("created_at", { ascending: false }).limit(50),
        sb.from("offers").select("*").eq("technician_id", p.id).eq("status", "pending"),
        sb.from("profiles").select("wallet_balance,lat,lng").eq("id", p.id).single(),
      ]);
      if (me) { Object.assign(S.profile, me); setNav(); }
      const myOffers = {};
      (mine || []).forEach((o) => (myOffers[o.request_id] = o));
      const list = (reqs || []).map((r) => ({ ...r, km: distanceKm(S.profile.lat, S.profile.lng, r.lat, r.lng) }))
        .filter((r) => r.km == null || r.km <= RADIUS_KM)
        .sort((a, b) => (a.km ?? 99) - (b.km ?? 99));
      const ids = new Set(list.map((r) => r.id));
      if (known && [...ids].some((x) => !known.has(x))) { beep(); toast("طلب جديد قريب منك 🔔"); }
      known = ids;
      const noLoc = S.profile.lat == null ? `<div class="guide" style="margin-bottom:12px">شغّل "متاح للشغل" عشان نحدد مكانك ونوريك الطلبات القريبة بس.</div>` : "";
      $("#list").innerHTML = noLoc + (list.length ? list.map((r) => techRequestCard(r, myOffers[r.id])).join("")
        : `<div class="empty">${ic("radar")}<div>مفيش طلبات قريبة دلوقتي</div><div class="small">هننبهك أول ما يجي طلب 🔔</div></div>`);
      bindTechCards(list);
    };
    await draw();
    listen("open", "requests", null, () => draw().catch(console.error));
    listen("myoffers", "offers", `technician_id=eq.${p.id}`, (x) => {
      if (x.new && x.new.status === "accepted") { beep(); toast("الزبون قبل عرضك! 🎉"); location.hash = "#/job/" + x.new.request_id; return; }
      draw().catch(console.error);
    });
    every(30000, () => draw().catch(console.error));
  }

  function techRequestCard(r, o) {
    const fee = (Number(r.offered_price) * S.settings.commission_pct) / 100;
    let offerBox;
    if (o) {
      const expired = minutesAgo(o.updated_at) >= OFFER_TTL_MIN;
      offerBox = `<div class="guide">
        <div class="row between"><span>عرضك: <b>${money(o.price)}</b></span>${expired ? `<span class="badge red">انتهى</span>` : `<span class="badge amber">مستني رد الزبون</span>`}</div>
        ${o.customer_counter ? `<div style="margin-top:8px">💬 الزبون عرض <b>${money(o.customer_counter)}</b></div>
          <button class="btn ok small acc-counter" data-id="${o.id}" style="margin-top:8px">موافق على ${money(o.customer_counter)}</button>` : ""}
        <button class="btn link withdraw" data-id="${o.id}" style="padding:6px 0 0">سحب العرض</button>
      </div>`;
    } else {
      offerBox = `
        <div class="row" style="margin-top:12px">
          <button class="btn ok small grow take" data-id="${r.id}" data-p="${r.offered_price}">قبول بـ ${money(r.offered_price)}</button>
          <button class="btn ghost small offer" data-id="${r.id}">سعر تاني</button>
        </div>
        <div class="row between" style="margin-top:8px">
          <span class="muted small">هوصل خلال</span>
          <select id="e-${r.id}" style="width:130px;padding:8px 10px">${[15, 30, 45, 60, 90].map((m) => `<option value="${m}">${num(m)} دقيقة</option>`).join("")}</select>
        </div>
        <div class="muted small" style="margin-top:6px">عمولة التطبيق لو اتقبلت: حوالي ${money(fee)}</div>`;
    }
    return `<div class="card">
      <div class="row top">
        ${svcIcon(r.service, "li-ic")}
        <div class="grow"><b>${esc(jobName(r) || svcName(r.service))}</b>
          <div class="muted small">${r.km != null ? `${ic("pin", "sm")} ${num(r.km.toFixed(1))} كم • ` : ""}${WHEN[r.when_text] || ""} • ${timeAgo(r.created_at)}</div></div>
        <div class="price brand">${money(r.offered_price)}</div>
      </div>
      <div style="margin-top:8px">${esc(r.description)}</div>
      ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
      ${offerBox}
    </div>`;
  }

  function bindTechCards(list) {
    const p = S.profile;
    const send = async (reqId, price, eta) => {
      const fee = (price * S.settings.commission_pct) / 100;
      if (Number(p.wallet_balance) < fee) throw new Error(`رصيدك مش كفاية للعمولة (${money(fee)}). اشحن رصيدك الأول.`);
      const { error } = await sb.from("offers").insert({ request_id: reqId, technician_id: p.id, price, eta_minutes: eta });
      if (error) throw error;
      toast("عرضك اتبعت للزبون ✅");
    };
    $$(".take").forEach((b) => (b.onclick = () => run(b, () => send(b.dataset.id, Number(b.dataset.p), Number($("#e-" + b.dataset.id).value)))));
    $$(".offer").forEach((b) => (b.onclick = () => run(b, async () => {
      const req = list.find((x) => x.id === b.dataset.id);
      const max = req && req.market_price ? Number(req.market_price) : null;
      const v = await askNumber("اعرض سعرك", max ? `أقصى سعر مسموح ${money(max)} (سعر السوق)` : "", Number(req ? req.offered_price : 0), "ابعت العرض");
      if (!v) return;
      if (max && v > max) throw new Error(`أعلى سعر مسموح ${money(max)} (سعر السوق)`);
      await send(b.dataset.id, v, Number($("#e-" + b.dataset.id).value));
    })));
    $$(".acc-counter").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.rpc("accept_counter", { p_offer: b.dataset.id });
      if (error) throw error;
      toast("وافقت على سعر الزبون، مستنيين يأكد");
    })));
    $$(".withdraw").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("offers").delete().eq("id", b.dataset.id);
      if (error) throw error;
      toast("اتسحب العرض");
    })));
  }

  async function viewTechJobs() {
    render(`<h1>شغلاناتي</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("requests").select("*").eq("technician_id", S.profile.id).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const done = (data || []).filter((r) => r.status === "done");
    const earned = done.reduce((s, r) => s + Number(r.final_price || 0) - Number(r.commission || 0), 0);
    $("#list").innerHTML = `<div class="hero"><div class="muted" style="color:#C3C9D4">صافي أرباحك</div><div class="price" style="color:#fff;font-size:30px">${money(earned)}</div><div class="small" style="color:#C3C9D4">${num(done.length)} شغلانة خلصت</div></div>` +
      ((data || []).length ? data.map((r) => `
        <a class="card click list-item" href="#/job/${r.id}">
          ${svcIcon(r.service, "li-ic")}
          <div class="grow">
            <div class="row between"><b>${esc(jobName(r) || svcName(r.service))}</b>${badge(r.status)}</div>
            <div class="row between"><span class="muted small">${timeAgo(r.created_at)}</span><b>${money(r.final_price)}</b></div>
          </div>
        </a>`).join("") : `<div class="empty">${ic("tools")}<div>لسه مفيش شغلانات</div></div>`);
  }

  async function viewTechJob(id) {
    const draw = async () => {
      const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
      if (error) throw error;
      const cust = (await profilesMap([r.customer_id]))[r.customer_id] || {};
      const next = NEXT_STEP[r.status];
      const idx = JOB_FLOW.indexOf(r.status);
      S.maps.forEach((m) => m.remove()); S.maps = [];
      render(`
        <div class="row" style="margin-bottom:12px">
          <a href="#/myjobs" class="icon-btn">${ic("back")}</a>
          ${svcIcon(r.service, "li-ic")}
          <div class="grow"><h3>${esc(jobName(r) || svcName(r.service))}</h3><div class="muted small">${timeAgo(r.created_at)}</div></div>
          ${badge(r.status)}
        </div>
        <div id="jmap" class="map" style="margin-bottom:12px"></div>
        <div class="card">
          <div class="row top">
            <div class="avatar">${initial(cust.full_name)}</div>
            <div class="grow"><h3>${esc(cust.full_name || "الزبون")}</h3><div class="muted small">📍 ${esc(r.address)}</div></div>
            <div class="price">${money(r.final_price)}</div>
          </div>
          <div style="margin-top:10px">${esc(r.description)}</div>
          ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
          <div class="track"><div class="bar" style="width:calc(${(idx / 4) * 100}% - ${idx === 4 ? 24 : 0}px)"></div>
            ${FLOW_AR.map((s, i) => `<div class="st ${i <= idx ? "on" : ""}"><div class="dot">${i <= idx ? ic("check") : ""}</div>${s}</div>`).join("")}
          </div>
          ${r.status !== "done" ? `<div class="row">
            <a class="btn dark small grow" href="tel:${esc(cust.phone)}">${ic("phone", "sm")} اتصل</a>
            <a class="btn light small grow" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}">${ic("nav", "sm")} الطريق</a>
          </div>` : ""}
        </div>
        ${next ? `<button class="btn" id="next">${next[1]}</button>` : ""}
        ${r.status === "done" ? `<div class="card center">${ic("check", "lg")}<h3>الشغلانة خلصت</h3><div class="muted small">العمولة اللي اتخصمت: ${money(r.commission)}</div></div>` : ""}`);
      const m = makeMap($("#jmap"), [r.lat, r.lng], 15);
      L.marker([r.lat, r.lng], { icon: pinIcon("home", "#0E1726") }).addTo(m);
      if (["assigned", "on_the_way", "arrived"].includes(r.status)) startSharing();
      if ($("#next")) $("#next").onclick = (e) => run(e.currentTarget, async () => {
        if (next[0] === "done" && !(await confirmBox("الشغل خلص؟", "الزبون هيقدر يقيّمك بعد كده.", "أيوه خلص"))) return;
        if (next[0] === "on_the_way") startSharing();
        const { error } = await sb.rpc("update_job_status", { p_request: r.id, p_status: next[0] });
        if (error) throw error;
        await draw();
      });
    };
    await draw();
  }

  async function viewWallet() {
    const p = S.profile;
    render(`
      <div class="hero">
        <div style="color:#C3C9D4">رصيدك</div>
        <div class="price" id="bal" style="color:#fff;font-size:34px">${money(p.wallet_balance)}</div>
        <div class="small" style="color:#C3C9D4">عمولة التطبيق ${num(S.settings.commission_pct)}% من كل شغلانة بتتقبل</div>
      </div>
      <div class="card">
        <h3>اشحن رصيد</h3>
        <div class="guide">${esc(CFG.PAYMENT_INFO)}</div>
        <label>المبلغ (جنيه)</label><input id="amt" type="number" inputmode="numeric" />
        <label>طريقة التحويل</label>
        <div class="seg" id="mth">${["Vodafone Cash", "InstaPay", "Fawry"].map((m, i) => `<button data-m="${m}" class="${i === 0 ? "on" : ""}">${m}</button>`).join("")}</div>
        <label>صورة التحويل</label><input id="shot" type="file" accept="image/*" />
        <button class="btn" id="send">ابعت طلب الشحن</button>
      </div>
      <h2>العمليات</h2><div id="tx"><div class="loading"><div class="spinner"></div></div></div>`);
    let method = "Vodafone Cash";
    $$("#mth button").forEach((b) => (b.onclick = () => { method = b.dataset.m; $$("#mth button").forEach((x) => x.classList.toggle("on", x === b)); }));
    const draw = async () => {
      const [{ data: tx }, { data: me }] = await Promise.all([
        sb.from("wallet_tx").select("*").eq("technician_id", p.id).order("created_at", { ascending: false }).limit(50),
        sb.from("profiles").select("wallet_balance").eq("id", p.id).single(),
      ]);
      if (me) { S.profile.wallet_balance = me.wallet_balance; $("#bal").textContent = money(me.wallet_balance); setNav(); }
      const st = { pending: ["تحت المراجعة", "amber"], approved: ["تم", "ok"], rejected: ["مرفوض", "red"] };
      $("#tx").innerHTML = (tx || []).length ? `<div class="card">${tx.map((t) => `
        <div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
          <div><b>${t.type === "topup" ? "شحن" : "عمولة"}</b><div class="muted small">${timeAgo(t.created_at)}</div></div>
          <div style="text-align:left"><b style="color:${t.amount < 0 ? "var(--red)" : "var(--ok)"};direction:ltr;display:inline-block">${t.amount > 0 ? "+" : ""}${num(Number(t.amount))}</b>
          <div><span class="badge ${st[t.status][1]}">${st[t.status][0]}</span></div></div>
        </div>`).join("")}</div>` : `<div class="empty">${ic("wallet")}<div>مفيش عمليات لسه</div></div>`;
    };
    await draw();
    $("#send").onclick = (e) => run(e.currentTarget, async () => {
      const amount = Number($("#amt").value);
      if (!(amount > 0)) throw new Error("اكتب المبلغ");
      if (!$("#shot").files[0]) throw new Error("ارفع صورة التحويل");
      const path = await upload("private", $("#shot").files[0], "topup");
      const { error } = await sb.from("wallet_tx").insert({
        technician_id: p.id, type: "topup", amount, method, screenshot_path: path, status: "pending",
      });
      if (error) throw error;
      $("#amt").value = ""; $("#shot").value = "";
      toast("طلب الشحن اتبعت، هيتراجع قريب ✅");
      await draw();
    });
    listen("me", "profiles", `id=eq.${p.id}`, () => draw().catch(console.error));
  }

  // ======================= ADMIN =======================
  async function viewAdmin(tab) {
    if (tab === "more") return adminMore();
    if (tab === "topups") return adminTopups();
    if (tab === "requests") return adminRequests();
    if (tab === "reports") return adminReports();
    if (tab === "settings") return adminSettings();
    if (tab === "stats") return adminStats();
    return adminTechs();
  }

  function adminMore() {
    const item = (href, i, t) => `<a class="card click list-item" href="${href}"><div class="li-ic" style="background:#0E1726">${ic(i)}</div><b class="grow">${t}</b>${ic("chev")}</a>`;
    render(`<h1>لوحة التحكم</h1>
      ${item("#/admin/stats", "chart", "الإحصائيات")}
      ${item("#/admin/settings", "gear", "الأسعار والعمولة")}
      ${item("#/admin/reports", "alert", "الشكاوى")}
      ${item("#/profile", "user", "حسابي")}`);
  }

  async function adminTechs() {
    render(`<h1>الصنايعية</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("profiles").select("*").eq("role", "technician").order("created_at", { ascending: false });
    if (error) throw error;
    const order = { pending: 0, approved: 1, blocked: 2 };
    data.sort((a, b) => order[a.status] - order[b.status]);
    const rows = await Promise.all(data.map(async (t) => {
      const [f, b] = await Promise.all([signedUrl(t.id_front_path), signedUrl(t.id_back_path)]);
      const flagged = t.rating_count >= 5 && Number(t.rating_avg) < 3;
      return `<div class="card">
        <div class="row top">
          <div class="avatar">${initial(t.full_name)}</div>
          <div class="grow"><h3>${esc(t.full_name)}</h3>
            <div class="muted small" style="direction:ltr;text-align:right">${esc(t.phone)}</div>
            <div class="small">${(t.services || []).map(svcName).join(" • ")} • ${esc(t.area)}</div></div>
          <span class="badge ${t.status === "pending" ? "amber" : t.status === "blocked" ? "red" : "ok"}">${{ pending: "مستني مراجعة", approved: "مفعّل", blocked: "موقوف" }[t.status]}</span>
        </div>
        <div class="small" style="margin-top:6px">${stars(t.rating_avg, t.rating_count)} • ${num(t.jobs_count)} شغلانة • رصيد ${money(t.wallet_balance)} ${flagged ? `<span class="badge red">تقييم ضعيف</span>` : ""}</div>
        <div class="photos">${f ? `<a href="${f}" target="_blank"><img src="${f}"/></a>` : ""}${b ? `<a href="${b}" target="_blank"><img src="${b}"/></a>` : ""}</div>
        <div class="row" style="margin-top:10px">
          ${t.status !== "approved" ? `<button class="btn ok small grow st" data-id="${t.id}" data-s="approved">تفعيل</button>` : ""}
          ${t.status !== "blocked" ? `<button class="btn ghost small grow st" data-id="${t.id}" data-s="blocked">إيقاف</button>` : ""}
          <a class="icon-btn" href="tel:${esc(t.phone)}">${ic("phone", "sm")}</a>
        </div></div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="empty">${ic("workers")}<div>مفيش صنايعية لسه</div></div>`;
    $$(".st").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("profiles").update({ status: b.dataset.s }).eq("id", b.dataset.id);
      if (error) throw error;
      toast("اتحدث ✅");
      adminTechs();
    })));
  }

  async function adminTopups() {
    render(`<h1>طلبات الشحن</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("wallet_tx").select("*").eq("type", "topup").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const techs = await profilesMap(data.map((t) => t.technician_id));
    data.sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0));
    const rows = await Promise.all(data.map(async (t) => {
      const u = await signedUrl(t.screenshot_path);
      return `<div class="card">
        <div class="row between"><h3>${esc((techs[t.technician_id] || {}).full_name || "")}</h3><span class="price">${money(t.amount)}</span></div>
        <div class="muted small">${esc(t.method)} • ${timeAgo(t.created_at)} • ${{ pending: "مستني", approved: "اتقبل", rejected: "اترفض" }[t.status]}</div>
        ${u ? `<div class="photos"><a href="${u}" target="_blank"><img src="${u}"/></a></div>` : ""}
        ${t.status === "pending" ? `<div class="row" style="margin-top:10px">
          <button class="btn ok small grow rv" data-id="${t.id}" data-a="1">قبول</button>
          <button class="btn ghost small grow rv" data-id="${t.id}" data-a="0">رفض</button></div>` : ""}
      </div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="empty">${ic("cash")}<div>مفيش طلبات شحن</div></div>`;
    $$(".rv").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.rpc("review_topup", { p_tx: b.dataset.id, p_approve: b.dataset.a === "1" });
      if (error) throw error;
      toast("تم ✅");
      adminTopups();
    })));
  }

  async function adminRequests() {
    render(`<h1>كل الطلبات</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const ppl = await profilesMap(data.flatMap((r) => [r.customer_id, r.technician_id]));
      $("#list").innerHTML = data.map((r) => `<div class="card list-item">
        ${svcIcon(r.service, "li-ic")}
        <div class="grow">
          <div class="row between"><b>${esc(jobName(r) || svcName(r.service))}</b>${badge(r.status)}</div>
          <div class="muted small">👤 ${esc((ppl[r.customer_id] || {}).full_name || "")} ${r.technician_id ? `• 👷 ${esc((ppl[r.technician_id] || {}).full_name || "")}` : ""} • ${timeAgo(r.created_at)}</div>
          <div class="small">${money(r.final_price || r.offered_price)} ${r.commission ? `• عمولة ${money(r.commission)}` : ""}</div>
        </div></div>`).join("") || `<div class="empty">${ic("list")}<div>مفيش طلبات</div></div>`;
    };
    await draw();
    listen("allreq", "requests", null, () => draw().catch(console.error));
  }

  async function adminReports() {
    render(`<h1>الشكاوى</h1><div id="list"><div class="loading"><div class="spinner"></div></div></div>`);
    const { data, error } = await sb.from("reports").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const ppl = await profilesMap(data.map((r) => r.reporter_id));
    $("#list").innerHTML = data.map((r) => `<div class="card">
      <div class="row between"><h3>${esc((ppl[r.reporter_id] || {}).full_name || "")}</h3><span class="badge ${r.status === "open" ? "amber" : "ok"}">${r.status === "open" ? "مفتوحة" : "اتقفلت"}</span></div>
      <div>${esc(r.body)}</div>
      <div class="muted small" style="direction:ltr;text-align:right">${esc((ppl[r.reporter_id] || {}).phone || "")} • ${timeAgo(r.created_at)}</div>
      ${r.status === "open" ? `<button class="btn light small close-r" data-id="${r.id}" style="margin-top:10px">قفل الشكوى</button>` : ""}
    </div>`).join("") || `<div class="empty">${ic("check")}<div>مفيش شكاوى 🎉</div></div>`;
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
    render(`<h1>الأسعار والعمولة</h1>
      <div class="card">
        <label style="margin-top:0">نسبة العمولة من الصنايعي %</label><input id="pct" type="number" value="${st.commission_pct}" />
        <label>خصم سعر التطبيق عن سعر السوق %</label><input id="disc" type="number" value="${st.discount_pct}" />
        <label>أقل سعر يقدر الزبون يقترحه (% من سعر التطبيق)</label><input id="minp" type="number" value="${st.min_offer_pct}" />
        <div class="guide">مثال: سعر السوق 200 والخصم 10% ← سعر التطبيق 180. لو الحد الأدنى 90% ← الزبون ميقدرش يقترح أقل من 162، والصنايعي ميقدرش يعرض أكتر من 200.</div>
      </div>
      <h2>أسعار السوق لكل شغلانة</h2>
      <div class="muted small" style="margin-bottom:8px">"المتوسط الفعلي" = متوسط الأسعار اللي اتفق عليها آخر 30 يوم.</div>
      ${Object.keys(SERVICES).map((k) => `<div class="card"><div class="row" style="margin-bottom:6px">${svcIcon(k, "li-ic")}<h3>${svcName(k)}</h3></div>
        <table>${S.jobTypes.filter((j) => j.service === k).map((j) => {
          const a = avg[j.id]; const m = a ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
          return `<tr>
            <td>${esc(j.name_ar)}<div class="muted small">${m ? `المتوسط الفعلي ${money(m)} (${num(a.length)})` : "لسه مفيش شغلانات"} • التطبيق ${money(appPrice(Number(j.market_price)))}</div></td>
            <td style="width:100px"><input type="number" class="mp" data-id="${j.id}" value="${Number(j.market_price)}" style="padding:10px" /></td>
            <td style="width:40px"><span class="toggle" style="width:44px;height:26px"><input type="checkbox" class="act" data-id="${j.id}" ${j.active ? "checked" : ""} /><i></i></span></td>
          </tr>`;
        }).join("")}</table>
        <div class="row" style="margin-top:10px">
          <input class="grow" id="nn-${k}" placeholder="شغلانة جديدة" />
          <input style="width:90px" id="np-${k}" type="number" placeholder="السعر" />
          <button class="btn light small add" data-s="${k}">إضافة</button>
        </div></div>`).join("")}
      <button class="btn" id="save">حفظ كل التعديلات</button>`);
    $$(".toggle").forEach((t) => (t.onclick = (e) => { if (e.target.tagName !== "INPUT") { const i = $("input", t); i.checked = !i.checked; } }));
    $$(".add").forEach((b) => (b.onclick = () => run(b, async () => {
      const k = b.dataset.s, name_ar = $("#nn-" + k).value.trim(), market_price = Number($("#np-" + k).value);
      if (!name_ar || !(market_price > 0)) throw new Error("اكتب اسم الشغلانة وسعرها");
      const { error } = await sb.from("job_types").insert({ service: k, name_ar, market_price, sort: 50 });
      if (error) throw error;
      toast("اتضافت ✅");
      adminSettings();
    })));
    $("#save").onclick = (e) => run(e.currentTarget, async () => {
      const { error } = await sb.from("settings").update({
        commission_pct: Number($("#pct").value), discount_pct: Number($("#disc").value), min_offer_pct: Number($("#minp").value),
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
      toast("اتحفظ ✅");
      adminSettings();
    });
  }

  async function adminStats() {
    render(`<h1>الإحصائيات</h1><div id="k"><div class="loading"><div class="spinner"></div></div></div>`);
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
      ["كل الطلبات", num((reqs || []).length)], ["شغلانات اتفق عليها", num(agreed.length)],
      ["عمولة النهارده", money(sum(tday, "commission"))], ["عمولة الشهر", money(sum(tmon, "commission"))],
      ["قيمة الشغل الشهر ده", money(sum(tmon, "final_price"))], ["إجمالي العمولة", money(sum(agreed, "commission"))],
      ["صنايعية مفعّلين", num(techs || 0)], ["زباين", num(custs || 0)],
    ].map(([t, v]) => `<div class="card"><div class="num">${v}</div><div class="muted small">${t}</div></div>`).join("");
  }

  // ---------------- boot ----------------
  async function boot() {
    const { data } = await sb.auth.getSession();
    S.session = data.session;
    if (S.session) await loadSettings().catch(console.error);
    sb.auth.onAuthStateChange((ev, session) => {
      const was = !!S.session;
      S.session = session;
      setTimeout(async () => {
        if (ev === "SIGNED_OUT") { S.profile = null; stopSharing(); location.hash = "#/"; router(); }
        else if (ev === "SIGNED_IN" && !was) { S.profile = null; await loadSettings().catch(console.error); location.hash = "#/"; router(); }
      }, 0);
    });
    window.addEventListener("hashchange", router);
    router();
  }
  boot();
})();
