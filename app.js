/* =========================================================
   صنايعي - inDrive-style marketplace for home technicians
   Plain JS + Supabase + Leaflet (OpenStreetMap). No build step.
   ========================================================= */
(function () {
  "use strict";

  const CFG = window.APP_CONFIG;
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

  const SERVICES = {
    plumbing: { ar: "سباكة", ic: "🚰" },
    electrical: { ar: "كهرباء", ic: "💡" },
    ac: { ar: "تكييف", ic: "❄️" },
  };
  const STATUS = {
    open: ["مستني عروض", "amber"],
    assigned: ["تم الاتفاق", "blue"],
    on_the_way: ["الصنايعي في الطريق", "blue"],
    arrived: ["الصنايعي وصل", "blue"],
    working: ["شغال", "blue"],
    done: ["خلص", ""],
    cancelled: ["اتلغى", "red"],
  };
  const JOB_FLOW = ["assigned", "on_the_way", "arrived", "working", "done"];
  const NEXT_STEP = {
    assigned: ["on_the_way", "أنا في الطريق 🚗"],
    on_the_way: ["arrived", "وصلت 📍"],
    arrived: ["working", "بدأت الشغل 🔧"],
    working: ["done", "خلصت الشغل ✅"],
  };
  const RADIUS_KM = 5;
  const OFFER_TTL_MIN = 10;
  const CAIRO = [30.0444, 31.2357];

  const S = {
    session: null, profile: null, jobTypes: [], settings: { commission_pct: 10, discount_pct: 10, min_offer_pct: 90 },
    channels: [], timers: [], maps: [], geoWatch: null, lastGeoSave: 0,
  };

  // ---------------- helpers ----------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = () => $("#app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => `${Number(n || 0).toLocaleString("ar-EG")} جنيه`;
  const svc = (k) => SERVICES[k] ? `${SERVICES[k].ic} ${SERVICES[k].ar}` : k;
  const badge = (st) => { const [t, c] = STATUS[st] || [st, ""]; return `<span class="badge ${c}">${t}</span>`; };
  const stars = (avg, n) => `<span class="stars">★</span> ${Number(avg || 0).toFixed(1)} <span class="muted">(${n || 0})</span>`;
  const minutesAgo = (d) => (Date.now() - new Date(d).getTime()) / 60000;
  const timeAgo = (d) => {
    const m = Math.floor(minutesAgo(d));
    if (m < 1) return "دلوقتي";
    if (m < 60) return `من ${m} دقيقة`;
    const h = Math.floor(m / 60);
    if (h < 24) return `من ${h} ساعة`;
    return new Date(d).toLocaleDateString("ar-EG");
  };
  const phoneToEmail = (p) => `${p}@sanay3y.app`;
  const normPhone = (p) => String(p || "").replace(/[^\d]/g, "").replace(/^0020|^20(?=1)/, "0");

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
    if (/Invalid login/i.test(m)) return "رقم الموبايل أو كلمة السر غلط";
    if (/already registered|already exists/i.test(m)) return "الرقم ده متسجل قبل كده، سجل دخول";
    if (/Password should be/i.test(m)) return "كلمة السر لازم تكون 6 حروف أو أرقام على الأقل";
    if (/duplicate key.*offers/i.test(m)) return "إنت قدمت عرض على الطلب ده قبل كده";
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
  }
  function every(ms, fn) { S.timers.push(setInterval(fn, ms)); }
  function listen(name, table, filter, cb) {
    const opts = { event: "*", schema: "public", table };
    if (filter) opts.filter = filter;
    const ch = sb.channel(name + "-" + Math.random().toString(36).slice(2)).on("postgres_changes", opts, cb).subscribe();
    S.channels.push(ch);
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

  function makeMap(el, center, zoom = 14) {
    const m = L.map(el, { zoomControl: true }).setView(center, zoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap",
    }).addTo(m);
    S.maps.push(m);
    setTimeout(() => m.invalidateSize(), 200);
    return m;
  }
  const pin = (emoji) => L.divIcon({ html: `<div style="font-size:30px;line-height:30px">${emoji}</div>`, className: "", iconSize: [30, 30], iconAnchor: [15, 28] });

  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("الموبايل مش بيدعم تحديد الموقع"));
      navigator.geolocation.getCurrentPosition(
        (p) => resolve([p.coords.latitude, p.coords.longitude]),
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
  const floorPrice = (app) => Math.ceil(app * S.settings.min_offer_pct / 100);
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
    if (!S.profile) { nav.classList.add("hidden"); top.innerHTML = ""; return; }
    const r = S.profile.role;
    let items = [];
    if (r === "customer") items = [["#/", "🏠", "الرئيسية"], ["#/new", "➕", "طلب جديد"], ["#/profile", "👤", "حسابي"]];
    if (r === "technician") items = [["#/", "📋", "الطلبات"], ["#/myjobs", "🧰", "شغلاناتي"], ["#/wallet", "💰", "رصيدي"], ["#/profile", "👤", "حسابي"]];
    if (r === "admin") items = [["#/admin/techs", "👷", "الصنايعية"], ["#/admin/topups", "💰", "الشحن"], ["#/admin/requests", "📋", "الطلبات"], ["#/admin/more", "⚙️", "المزيد"]];
    const h = location.hash || "#/";
    nav.innerHTML = items.map(([href, ic, t]) => `<a href="${href}" class="${h === href ? "on" : ""}"><span class="ic">${ic}</span>${t}</a>`).join("");
    nav.classList.remove("hidden");
    top.innerHTML = r === "technician" ? `<span class="small">💰 ${money(S.profile.wallet_balance)}</span>` : "";
  }
  function render(html) { app().innerHTML = html; window.scrollTo(0, 0); }

  // ---------------- router ----------------
  async function router() {
    cleanup();
    const h = (location.hash || "#/").slice(1);
    const parts = h.split("/").filter(Boolean);
    try {
      if (!S.session) {
        setNav();
        return parts[0] === "signup" ? viewSignup() : viewLogin();
      }
      if (!S.profile) await loadProfile();
      setNav();
      const role = S.profile.role;
      if (parts[0] === "profile") return viewProfile();
      if (role === "customer") {
        if (parts[0] === "new") return viewNewRequest();
        if (parts[0] === "req" && parts[1]) return viewCustomerRequest(parts[1]);
        return viewCustomerHome();
      }
      if (role === "technician") {
        if (S.profile.status !== "approved") return viewTechPending();
        if (parts[0] === "myjobs") return viewTechJobs();
        if (parts[0] === "job" && parts[1]) return viewTechJob(parts[1]);
        if (parts[0] === "wallet") return viewWallet();
        return viewTechHome();
      }
      if (role === "admin") return viewAdmin(parts[1] || "techs");
    } catch (e) {
      console.error(e);
      render(`<div class="card">حصلت مشكلة: ${esc(errMsg(e))}<button class="btn light" onclick="location.reload()">جرب تاني</button></div>`);
    }
  }

  // ======================= AUTH =======================
  function viewLogin() {
    render(`
      <div class="hero"><h1>صنايعي أمين بسعر إنت تحدده</h1>
        <div>اكتب مشكلتك واقترح سعرك، والصنايعية القريبين يبعتولك عروضهم.</div></div>
      <div class="card">
        <h2>تسجيل الدخول</h2>
        <label>رقم الموبايل</label><input id="ph" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" />
        <label>كلمة السر</label><input id="pw" type="password" />
        <button class="btn" id="go">دخول</button>
        <a class="btn light" href="#/signup">معنديش حساب، سجّلني</a>
      </div>`);
    $("#go").onclick = (e) => run(e.target, async () => {
      const phone = normPhone($("#ph").value);
      if (phone.length < 10) throw new Error("اكتب رقم موبايل صحيح");
      const { error } = await sb.auth.signInWithPassword({ email: phoneToEmail(phone), password: $("#pw").value });
      if (error) throw error;
    });
  }

  function viewSignup() {
    let role = "customer";
    const chosen = new Set();
    render(`
      <h1>حساب جديد</h1>
      <div class="card">
        <label>إنت عايز إيه؟</label>
        <div class="chips" id="roles">
          <button class="chip on" data-r="customer">محتاج صنايعي</button>
          <button class="chip" data-r="technician">أنا صنايعي</button>
        </div>
        <label>الاسم</label><input id="nm" />
        <label>رقم الموبايل</label><input id="ph" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" />
        <label>كلمة السر (6 على الأقل)</label><input id="pw" type="password" />
        <div id="techFields" class="hidden">
          <label>شغلتك إيه؟</label>
          <div class="chips" id="svcs">${Object.keys(SERVICES).map((k) => `<button class="chip" data-s="${k}">${svc(k)}</button>`).join("")}</div>
          <label>المنطقة اللي بتشتغل فيها</label><input id="area" placeholder="مثلاً: مدينة نصر" />
          <label>صورة البطاقة (وش)</label><input id="idf" type="file" accept="image/*" />
          <label>صورة البطاقة (ضهر)</label><input id="idb" type="file" accept="image/*" />
          <div class="muted small">صور البطاقة بيشوفها فريق المراجعة بس، عشان أمان الزباين.</div>
        </div>
        <button class="btn" id="go">تسجيل</button>
        <a class="btn light" href="#/login">عندي حساب</a>
      </div>`);
    $$("#roles .chip").forEach((b) => (b.onclick = () => {
      role = b.dataset.r;
      $$("#roles .chip").forEach((x) => x.classList.toggle("on", x === b));
      $("#techFields").classList.toggle("hidden", role !== "technician");
    }));
    $$("#svcs .chip").forEach((b) => (b.onclick = () => {
      const k = b.dataset.s;
      chosen.has(k) ? chosen.delete(k) : chosen.add(k);
      b.classList.toggle("on", chosen.has(k));
    }));
    $("#go").onclick = (e) => run(e.target, async () => {
      const full_name = $("#nm").value.trim();
      const phone = normPhone($("#ph").value);
      const password = $("#pw").value;
      if (!full_name) throw new Error("اكتب اسمك");
      if (!/^01\d{9}$/.test(phone)) throw new Error("اكتب رقم موبايل مصري صحيح (11 رقم)");
      if (password.length < 6) throw new Error("كلمة السر لازم 6 على الأقل");
      if (role === "technician") {
        if (!chosen.size) throw new Error("اختار شغلتك");
        if (!$("#idf").files[0] || !$("#idb").files[0]) throw new Error("ارفع صورة البطاقة الوش والضهر");
      }
      const { data, error } = await sb.auth.signUp({
        email: phoneToEmail(phone), password,
        options: { data: { role, full_name, phone } },
      });
      if (error) throw error;
      if (!data.session) throw new Error("اتعمل الحساب بس محتاج تفعيل. (لازم صاحب التطبيق يقفل تأكيد الإيميل في Supabase)");
      S.session = data.session;
      if (role === "technician") {
        const f = await upload("private", $("#idf").files[0], "id_front");
        const b = await upload("private", $("#idb").files[0], "id_back");
        await sb.from("profiles").update({
          services: [...chosen], area: $("#area").value.trim(), id_front_path: f, id_back_path: b,
        }).eq("id", data.session.user.id);
      }
      S.profile = null;
      toast("أهلاً بيك 👋");
      location.hash = "#/";
      router();
    });
  }

  // ======================= PROFILE =======================
  function viewProfile() {
    const p = S.profile;
    const roleAr = { customer: "زبون", technician: "صنايعي", admin: "أدمن" }[p.role];
    render(`
      <h1>حسابي</h1>
      <div class="card">
        <h3>${esc(p.full_name)}</h3>
        <div class="muted">${esc(p.phone)} · ${roleAr}</div>
        ${p.role === "technician" ? `<div style="margin-top:8px">${stars(p.rating_avg, p.rating_count)} · ${p.jobs_count} شغلانة</div>
          <div class="muted">${(p.services || []).map(svc).join(" · ")} — ${esc(p.area)}</div>` : ""}
      </div>
      <div class="card">
        <label>الاسم</label><input id="nm" value="${esc(p.full_name)}" />
        ${p.role === "technician" ? `<label>المنطقة</label><input id="area" value="${esc(p.area)}" />` : ""}
        <button class="btn light" id="save">حفظ</button>
      </div>
      <button class="btn red" id="out">تسجيل خروج</button>`);
    $("#save").onclick = (e) => run(e.target, async () => {
      const upd = { full_name: $("#nm").value.trim() };
      if ($("#area")) upd.area = $("#area").value.trim();
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) throw error;
      Object.assign(S.profile, upd);
      toast("اتحفظ ✅");
    });
    $("#out").onclick = async () => { stopSharing(); await sb.auth.signOut(); };
  }

  // ======================= CUSTOMER =======================
  async function viewCustomerHome() {
    render(`
      <div class="hero"><h1>أهلاً ${esc(S.profile.full_name.split(" ")[0])} 👋</h1>
        <div>عندك عطل؟ اطلب صنايعي واقترح السعر اللي يناسبك.</div>
        <a class="btn amber" href="#/new">اطلب صنايعي دلوقتي</a></div>
      <h2>طلباتي</h2><div id="list"><div class="loading">...</div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").eq("customer_id", S.profile.id).order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      $("#list").innerHTML = (data || []).length ? data.map((r) => `
        <a class="card click" style="display:block;text-decoration:none;color:inherit" href="#/req/${r.id}">
          <div class="row between"><h3>${svc(r.service)} ${jobName(r) ? "· " + esc(jobName(r)) : ""}</h3>${badge(r.status)}</div>
          <div class="muted">${esc(r.description).slice(0, 80)}</div>
          <div class="row between" style="margin-top:6px"><span class="price">${money(r.final_price || r.offered_price)}</span><span class="muted small">${timeAgo(r.created_at)}</span></div>
        </a>`).join("") : `<div class="card muted">لسه معملتش طلبات.</div>`;
    };
    await draw();
    listen("myreq", "requests", `customer_id=eq.${S.profile.id}`, draw);
  }

  function viewNewRequest() {
    let service = "plumbing";
    let jt = null;
    let loc = null;
    const files = [];
    render(`
      <h1>طلب صنايعي</h1>
      <div class="card">
        <label>الخدمة</label>
        <div class="chips" id="svcs">${Object.keys(SERVICES).map((k) => `<button class="chip ${k === service ? "on" : ""}" data-s="${k}">${svc(k)}</button>`).join("")}</div>
        <label>نوع الشغلانة</label>
        <div class="chips" id="jobs"></div>
        <label>اوصف المشكلة</label>
        <textarea id="desc" placeholder="مثلاً: الحنفية في المطبخ بتنقط ومحتاجة تتغير"></textarea>
        <label>صور للعطل (لحد 3 صور)</label>
        <input id="ph" type="file" accept="image/*" multiple />
        <div class="photos" id="prev"></div>
      </div>
      <div class="card">
        <label>مكانك</label>
        <button class="btn light small" id="me">📍 استخدم موقعي الحالي</button>
        <div class="muted small" style="margin-top:6px">أو دوس على الخريطة عشان تحدد المكان.</div>
        <div id="map" class="map"></div>
        <label>العنوان بالتفصيل</label>
        <input id="addr" placeholder="المنطقة، الشارع، رقم العمارة، الدور، الشقة" />
        <label>إمتى؟</label>
        <select id="when">
          <option value="now">دلوقتي</option>
          <option value="today">النهارده</option>
          <option value="tomorrow">بكره</option>
        </select>
      </div>
      <div class="card" id="priceCard">
        <div id="guide" class="muted">اختار نوع الشغلانة عشان تشوف السعر.</div>
        <label>سعرك للمصنعية (جنيه)</label>
        <input id="price" type="number" inputmode="numeric" />
        <div class="muted small" id="priceHint"></div>
        <div class="muted small">⚠️ السعر ده للمصنعية بس. قطع الغيار بتتحسب لوحدها بالفاتورة.</div>
        <button class="btn" id="send">ابعت الطلب للصنايعية</button>
      </div>`);
    const showPrice = () => {
      if (!jt) { $("#guide").className = "muted"; $("#guide").innerHTML = "اختار نوع الشغلانة عشان تشوف السعر."; $("#priceHint").textContent = ""; return; }
      const mk = Number(jt.market_price), ap = appPrice(mk), fl = floorPrice(ap);
      $("#guide").className = "guide";
      $("#guide").innerHTML = `
        <div class="row between"><span>متوسط سعر السوق</span><s>${money(mk)}</s></div>
        <div class="row between"><b>سعر صنايعي</b><span class="price">${money(ap)}</span></div>
        <div style="color:var(--green)">✅ هتوفر ${money(mk - ap)} عن سعر السوق</div>`;
      $("#price").value = ap;
      $("#price").min = fl; $("#price").max = mk;
      $("#priceHint").textContent = `تقدر تقترح من ${money(fl)} لـ ${money(mk)}. السعر الأعلى بيجيبلك عروض أسرع.`;
    };
    const showJobs = () => {
      const list = S.jobTypes.filter((j) => j.service === service && j.active);
      $("#jobs").innerHTML = list.map((j) => `<button class="chip ${jt && jt.id === j.id ? "on" : ""}" data-j="${j.id}">${esc(j.name_ar)}</button>`).join("");
      $$("#jobs .chip").forEach((b) => (b.onclick = () => {
        jt = jobType(Number(b.dataset.j));
        $$("#jobs .chip").forEach((x) => x.classList.toggle("on", x === b));
        showPrice();
      }));
    };
    showJobs();
    $$("#svcs .chip").forEach((b) => (b.onclick = () => {
      service = b.dataset.s; jt = null;
      $$("#svcs .chip").forEach((x) => x.classList.toggle("on", x === b));
      showJobs(); showPrice();
    }));
    $("#ph").onchange = () => {
      files.length = 0;
      Array.from($("#ph").files).slice(0, 3).forEach((f) => files.push(f));
      $("#prev").innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" />`).join("");
    };
    const map = makeMap($("#map"), CAIRO, 11);
    let marker = null;
    const setLoc = (lat, lng, zoom) => {
      loc = [lat, lng];
      if (marker) marker.setLatLng(loc); else marker = L.marker(loc, { icon: pin("📍") }).addTo(map);
      if (zoom) map.setView(loc, zoom);
    };
    map.on("click", (e) => setLoc(e.latlng.lat, e.latlng.lng));
    $("#me").onclick = (e) => run(e.target, async () => { const [a, o] = await getPosition(); setLoc(a, o, 16); });

    $("#send").onclick = (e) => run(e.target, async () => {
      const description = $("#desc").value.trim();
      const price = Number($("#price").value);
      if (!jt) throw new Error("اختار نوع الشغلانة");
      if (!description) throw new Error("اكتب المشكلة");
      if (!loc) throw new Error("حدد مكانك على الخريطة");
      if (!$("#addr").value.trim()) throw new Error("اكتب العنوان");
      const fl = floorPrice(appPrice(Number(jt.market_price)));
      if (!(price >= fl)) throw new Error(`أقل سعر مسموح للشغلانة دي ${money(fl)}`);
      e.target.textContent = "جاري الإرسال...";
      const photos = [];
      for (let i = 0; i < files.length; i++) photos.push(publicUrl(await upload("photos", files[i], "p" + i)));
      const { data, error } = await sb.from("requests").insert({
        customer_id: S.profile.id, service, job_type_id: jt.id, description, photos,
        lat: loc[0], lng: loc[1], address: $("#addr").value.trim(),
        when_text: $("#when").value, offered_price: price,
      }).select().single();
      if (error) throw error;
      toast("طلبك اتبعت للصنايعية القريبين ✅");
      location.hash = "#/req/" + data.id;
    });
  }

  async function viewCustomerRequest(id) {
    render(`<div class="loading">...</div>`);
    let lastOfferCount = -1;
    let techMarker = null, map = null;

    const draw = async () => {
      const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
      if (error) throw error;
      const whenAr = { now: "دلوقتي", today: "النهارده", tomorrow: "بكره" }[r.when_text] || r.when_text;
      let body = `
        <div class="row between"><h1>${svc(r.service)}</h1>${badge(r.status)}</div>
        <div class="card">
          ${jobName(r) ? `<h3>${esc(jobName(r))}</h3>` : ""}
          <div>${esc(r.description)}</div>
          ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
          <div class="muted small" style="margin-top:8px">📍 ${esc(r.address)} · ⏰ ${whenAr}</div>
        </div>`;

      if (r.status === "open") {
        const { data: offers } = await sb.from("offers").select("*").eq("request_id", id).eq("status", "pending").order("price");
        const fresh = (offers || []).filter((o) => minutesAgo(o.updated_at) < OFFER_TTL_MIN);
        if (lastOfferCount >= 0 && fresh.length > lastOfferCount) { beep(); toast("وصلك عرض جديد 🔔"); }
        lastOfferCount = fresh.length;
        const techs = await profilesMap(fresh.map((o) => o.technician_id));
        body += `
          <div class="card">
            <div class="row between"><span>سعرك المقترح</span><span class="price">${money(r.offered_price)}</span></div>
            ${r.market_price ? `<div class="muted small">متوسط سعر السوق: <s>${money(r.market_price)}</s> · كل العروض مش هتزيد عن سعر السوق</div>` : ""}
          </div>
          <h2>العروض (${fresh.length})</h2>`;
        if (!fresh.length) {
          body += `<div class="card muted">⏳ مستنيين الصنايعية القريبين يبعتوا عروضهم...</div>`;
          const room = r.market_price ? Number(r.market_price) - Number(r.offered_price) : 100;
          if (minutesAgo(r.created_at) > 5 && room > 0) {
            body += `<div class="card"><div>مفيش عروض لسه. ممكن تزوّد سعرك شوية عشان تجيلك عروض أسرع (ولسه مش هتعدي سعر السوق):</div>
              <div class="row wrap" style="margin-top:8px">
                ${[20, 50, 100].filter((n) => n <= room || n === 20).map((n) => `<button class="btn amber small raise" data-n="${Math.min(n, room)}">+${Math.min(n, room)}</button>`).join("")}
              </div></div>`;
          }
        }
        body += fresh.map((o) => {
          const t = techs[o.technician_id] || {};
          return `<div class="card offer ${o.customer_counter ? "counter" : ""}">
            <div class="row between"><h3>${esc(t.full_name || "صنايعي")}</h3><span class="price">${money(o.price)}</span></div>
            <div class="muted small">${stars(t.rating_avg, t.rating_count)} · ${t.jobs_count || 0} شغلانة · يوصل خلال ${o.eta_minutes} دقيقة</div>
            ${o.customer_counter ? `<div class="guide">إنت عرضت ${money(o.customer_counter)} — مستنيين رد الصنايعي</div>` : ""}
            <div class="row" style="margin-top:10px">
              <button class="btn small accept" data-id="${o.id}" data-p="${o.price}">قبول ✅</button>
              ${o.rounds < 2 ? `<button class="btn light small counter" data-id="${o.id}">رد بسعر تاني</button>` : ""}
            </div></div>`;
        }).join("");
        body += `<button class="btn light" id="cancel">إلغاء الطلب</button>`;
      } else if (r.status !== "cancelled") {
        const techs = await profilesMap([r.technician_id]);
        const t = techs[r.technician_id] || {};
        const stepIdx = JOB_FLOW.indexOf(r.status);
        body += `
          <div class="card">
            <div class="row between"><h3>👷 ${esc(t.full_name || "الصنايعي")}</h3><span class="price">${money(r.final_price)}</span></div>
            <div class="muted small">${stars(t.rating_avg, t.rating_count)} · ${t.jobs_count || 0} شغلانة</div>
            ${r.market_price && Number(r.market_price) > Number(r.final_price) ? `<div style="color:var(--green);margin-top:4px">✅ وفرت ${money(Number(r.market_price) - Number(r.final_price))} عن سعر السوق</div>` : ""}
            <div class="steps">${JOB_FLOW.map((s, i) => `<div class="${i <= stepIdx ? "on" : ""}"></div>`).join("")}</div>
            <div>${badge(r.status)}</div>
            ${r.status !== "done" ? `<a class="btn" href="tel:${esc(t.phone)}">📞 اتصل بالصنايعي</a>` : ""}
          </div>
          ${["assigned", "on_the_way", "arrived"].includes(r.status) ? `<div class="card"><h3>مكان الصنايعي</h3><div id="tmap" class="map"></div></div>` : ""}`;
        if (r.status === "done") {
          const { data: rt } = await sb.from("ratings").select("*").eq("request_id", id).maybeSingle();
          body += rt
            ? `<div class="card">تقييمك: ${"★".repeat(rt.stars)} ${esc(rt.comment)}</div>`
            : `<div class="card"><h3>قيّم الصنايعي</h3>
                <div class="big-stars" id="st">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}">★</button>`).join("")}</div>
                <textarea id="cm" placeholder="رأيك في الشغل (اختياري)"></textarea>
                <button class="btn" id="rate">إرسال التقييم</button></div>`;
        }
        body += `<button class="btn light" id="report">⚠️ عندي مشكلة في الطلب ده</button>`;
        // tech live location
        if (["assigned", "on_the_way", "arrived"].includes(r.status)) {
          setTimeout(() => {
            if (!$("#tmap")) return;
            map = makeMap($("#tmap"), [r.lat, r.lng], 14);
            L.marker([r.lat, r.lng], { icon: pin("🏠") }).addTo(map);
            if (t.lat) techMarker = L.marker([t.lat, t.lng], { icon: pin("🛠️") }).addTo(map);
            if (t.lat) map.fitBounds([[r.lat, r.lng], [t.lat, t.lng]], { padding: [40, 40] });
          }, 50);
        }
      } else {
        body += `<div class="card muted">الطلب ده اتلغى.</div>`;
      }
      S.maps.forEach((m) => m.remove()); S.maps = []; techMarker = null;
      render(body);
      bind(r);
    };

    const bind = (r) => {
      $$(".accept").forEach((b) => (b.onclick = () => run(b, async () => {
        if (!confirm(`تقبل العرض ده بـ ${money(b.dataset.p)}؟`)) return;
        const { error } = await sb.rpc("accept_offer", { p_offer: b.dataset.id });
        if (error) throw error;
        toast("تمام! الصنايعي جايلك ✅");
        await draw();
      })));
      $$(".counter").forEach((b) => (b.onclick = () => run(b, async () => {
        const v = Number(prompt("اكتب السعر اللي تقترحه على الصنايعي ده:"));
        if (!(v > 0)) return;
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
      if ($("#cancel")) $("#cancel").onclick = (e) => run(e.target, async () => {
        if (!confirm("متأكد إنك عايز تلغي الطلب؟")) return;
        const { error } = await sb.from("requests").update({ status: "cancelled" }).eq("id", r.id);
        if (error) throw error;
        await draw();
      });
      let chosen = 0;
      $$("#st button").forEach((b) => (b.onclick = () => {
        chosen = Number(b.dataset.n);
        $$("#st button").forEach((x) => x.classList.toggle("on", Number(x.dataset.n) <= chosen));
      }));
      if ($("#rate")) $("#rate").onclick = (e) => run(e.target, async () => {
        if (!chosen) throw new Error("اختار عدد النجوم");
        const { error } = await sb.rpc("rate_job", { p_request: r.id, p_stars: chosen, p_comment: $("#cm").value });
        if (error) throw error;
        toast("شكراً على تقييمك 🙏");
        await draw();
      });
      if ($("#report")) $("#report").onclick = (e) => run(e.target, async () => {
        const body = prompt("اكتب المشكلة وهنتواصل معاك:");
        if (!body) return;
        const { error } = await sb.from("reports").insert({ request_id: r.id, reporter_id: S.profile.id, body });
        if (error) throw error;
        toast("وصلتنا الشكوى، هنتواصل معاك ✅");
      });
      // live tech position
      if (r.technician_id && ["assigned", "on_the_way", "arrived"].includes(r.status)) {
        listen("techpos", "profiles", `id=eq.${r.technician_id}`, (p) => {
          const n = p.new;
          if (!n || n.lat == null || !map) return;
          if (techMarker) techMarker.setLatLng([n.lat, n.lng]);
          else techMarker = L.marker([n.lat, n.lng], { icon: pin("🛠️") }).addTo(map);
        });
      }
    };

    await draw();
    listen("offers", "offers", `request_id=eq.${id}`, () => draw().catch(console.error));
    listen("req", "requests", `id=eq.${id}`, () => draw().catch(console.error));
    every(30000, () => draw().catch(console.error)); // safety refresh + expiries
  }

  // ======================= TECHNICIAN =======================
  function viewTechPending() {
    const p = S.profile;
    render(`
      <div class="hero"><h1>${p.status === "blocked" ? "حسابك موقوف" : "حسابك تحت المراجعة ⏳"}</h1>
        <div>${p.status === "blocked" ? "تواصل معانا لو فيه سوء فهم." : "بنراجع بياناتك وصور البطاقة، وهنفعّل حسابك قريب. ارجع افتح التطبيق بعد شوية."}</div></div>
      <button class="btn light" onclick="location.reload()">تحديث</button>`);
    listen("me", "profiles", `id=eq.${p.id}`, (x) => {
      if (x.new && x.new.status === "approved") { S.profile = x.new; toast("حسابك اتفعّل 🎉"); router(); }
    });
  }

  async function viewTechHome() {
    const p = S.profile;
    const online = localStorage.getItem("online") === "1";
    if (online) startSharing();
    render(`
      <div class="card">
        <div class="row between">
          <label class="switch" style="margin:0"><input type="checkbox" id="on" ${online ? "checked" : ""}/> <span>${online ? "🟢 متاح للشغل" : "⚪ مش متاح"}</span></label>
          <a href="#/wallet" class="badge">💰 ${money(p.wallet_balance)}</a>
        </div>
        <div class="muted small" style="margin-top:6px">${(p.services || []).map(svc).join(" · ")} · الطلبات في دايرة ${RADIUS_KM} كم من مكانك</div>
      </div>
      <h2>طلبات قريبة منك</h2>
      <div id="list"><div class="loading">...</div></div>`);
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
      const noLoc = S.profile.lat == null ? `<div class="card guide">فعّل "متاح للشغل" عشان نحدد مكانك ونوريك الطلبات القريبة بس.</div>` : "";
      $("#list").innerHTML = noLoc + (list.length ? list.map((r) => techRequestCard(r, myOffers[r.id])).join("") : `<div class="card muted">مفيش طلبات قريبة دلوقتي. هننبهك أول ما يجي طلب 🔔</div>`);
      bindTechCards(list, myOffers);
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
    const whenAr = { now: "دلوقتي", today: "النهارده", tomorrow: "بكره" }[r.when_text] || r.when_text;
    let offerBox;
    if (o) {
      const expired = minutesAgo(o.updated_at) >= OFFER_TTL_MIN;
      offerBox = `<div class="guide">
        عرضك: <b>${money(o.price)}</b> ${expired ? `<span class="badge red">انتهى</span>` : `<span class="badge amber">مستني رد الزبون</span>`}
        ${o.customer_counter ? `<div style="margin-top:6px">💬 الزبون عرض <b>${money(o.customer_counter)}</b></div>
          <button class="btn small acc-counter" data-id="${o.id}">موافق على ${money(o.customer_counter)}</button>` : ""}
        <div class="row" style="margin-top:6px"><button class="btn light small withdraw" data-id="${o.id}">سحب العرض</button></div>
      </div>`;
    } else {
      offerBox = `
        ${r.market_price ? `<div class="muted small" style="margin-top:8px">أقصى سعر مسموح (سعر السوق): ${money(r.market_price)}</div>` : ""}
        <div class="row" style="margin-top:6px">
          <input class="grow" type="number" inputmode="numeric" id="p-${r.id}" value="${Number(r.offered_price)}" ${r.market_price ? `max="${Number(r.market_price)}"` : ""} />
          <select id="e-${r.id}" style="width:120px">${[15, 30, 45, 60, 90].map((m) => `<option value="${m}">${m} دقيقة</option>`).join("")}</select>
        </div>
        <div class="row">
          <button class="btn small take" data-id="${r.id}" data-p="${r.offered_price}">قبول ${money(r.offered_price)}</button>
          <button class="btn light small offer" data-id="${r.id}">ابعت سعري</button>
        </div>
        <div class="muted small" style="margin-top:4px">عمولة التطبيق لو اتقبلت: حوالي ${money(fee.toFixed(0))}</div>`;
    }
    return `<div class="card">
      <div class="row between"><h3>${svc(r.service)}</h3><span class="price">${money(r.offered_price)}</span></div>
      ${jobName(r) ? `<div><b>${esc(jobName(r))}</b></div>` : ""}
      <div>${esc(r.description)}</div>
      ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
      <div class="muted small" style="margin-top:6px">📍 ${r.km != null ? r.km.toFixed(1) + " كم" : ""} · ⏰ ${whenAr} · ${timeAgo(r.created_at)}</div>
      ${offerBox}
    </div>`;
  }

  function bindTechCards(list) {
    const p = S.profile;
    const send = async (reqId, price, eta) => {
      const fee = (price * S.settings.commission_pct) / 100;
      if (Number(p.wallet_balance) < fee) throw new Error(`رصيدك مش كفاية للعمولة (${money(fee.toFixed(0))}). اشحن رصيدك الأول.`);
      const { error } = await sb.from("offers").insert({ request_id: reqId, technician_id: p.id, price, eta_minutes: eta });
      if (error) throw error;
      toast("عرضك اتبعت للزبون ✅");
    };
    $$(".take").forEach((b) => (b.onclick = () => run(b, () => send(b.dataset.id, Number(b.dataset.p), Number($("#e-" + b.dataset.id).value)))));
    $$(".offer").forEach((b) => (b.onclick = () => run(b, () => {
      const v = Number($("#p-" + b.dataset.id).value);
      if (!(v > 0)) throw new Error("اكتب سعرك");
      const req = list.find((x) => x.id === b.dataset.id);
      if (req && req.market_price && v > Number(req.market_price)) throw new Error(`أعلى سعر مسموح ${money(req.market_price)} (سعر السوق)`);
      return send(b.dataset.id, v, Number($("#e-" + b.dataset.id).value));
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
    if (!list.length) return;
  }

  async function viewTechJobs() {
    render(`<h1>شغلاناتي</h1><div id="list"><div class="loading">...</div></div>`);
    const { data, error } = await sb.from("requests").select("*").eq("technician_id", S.profile.id).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const done = (data || []).filter((r) => r.status === "done");
    const earned = done.reduce((s, r) => s + Number(r.final_price || 0) - Number(r.commission || 0), 0);
    $("#list").innerHTML = `<div class="card row between"><span>صافي أرباحك (${done.length} شغلانة)</span><span class="price">${money(earned)}</span></div>` +
      ((data || []).length ? data.map((r) => `
        <a class="card click" style="display:block;text-decoration:none;color:inherit" href="#/job/${r.id}">
          <div class="row between"><h3>${svc(r.service)}</h3>${badge(r.status)}</div>
          <div class="muted">${esc(r.address)}</div>
          <div class="row between"><span class="price">${money(r.final_price)}</span><span class="muted small">${timeAgo(r.created_at)}</span></div>
        </a>`).join("") : `<div class="card muted">لسه مفيش شغلانات.</div>`);
  }

  async function viewTechJob(id) {
    const draw = async () => {
      const { data: r, error } = await sb.from("requests").select("*").eq("id", id).single();
      if (error) throw error;
      const cust = (await profilesMap([r.customer_id]))[r.customer_id] || {};
      const next = NEXT_STEP[r.status];
      const stepIdx = JOB_FLOW.indexOf(r.status);
      S.maps.forEach((m) => m.remove()); S.maps = [];
      render(`
        <div class="row between"><h1>${svc(r.service)}</h1>${badge(r.status)}</div>
        <div class="steps">${JOB_FLOW.map((s, i) => `<div class="${i <= stepIdx ? "on" : ""}"></div>`).join("")}</div>
        <div class="card">
          <div class="row between"><h3>👤 ${esc(cust.full_name || "الزبون")}</h3><span class="price">${money(r.final_price)}</span></div>
          <div>${esc(r.description)}</div>
          ${r.photos.length ? `<div class="photos">${r.photos.map((u) => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" /></a>`).join("")}</div>` : ""}
          <div class="muted" style="margin-top:6px">📍 ${esc(r.address)}</div>
          ${r.status !== "done" ? `<a class="btn" href="tel:${esc(cust.phone)}">📞 اتصل بالزبون</a>
          <a class="btn light" target="_blank" href="https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}">🧭 افتح الطريق على الخريطة</a>` : ""}
        </div>
        <div id="jmap" class="map"></div>
        ${next ? `<button class="btn amber" id="next">${next[1]}</button>` : ""}
        ${r.status === "done" ? `<div class="card">✅ الشغلانة خلصت. العمولة اللي اتخصمت: ${money(r.commission)}</div>` : ""}`);
      const m = makeMap($("#jmap"), [r.lat, r.lng], 15);
      L.marker([r.lat, r.lng], { icon: pin("🏠") }).addTo(m);
      if (["assigned", "on_the_way", "arrived"].includes(r.status)) startSharing();
      if ($("#next")) $("#next").onclick = (e) => run(e.target, async () => {
        if (next[0] === "done" && !confirm("متأكد إن الشغل خلص؟")) return;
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
      <h1>رصيدي</h1>
      <div class="card row between"><span>الرصيد الحالي</span><span class="price" id="bal">${money(p.wallet_balance)}</span></div>
      <div class="card">
        <h3>اشحن رصيد</h3>
        <div class="guide">${esc(CFG.PAYMENT_INFO)}</div>
        <div class="muted small" style="margin-top:6px">عمولة التطبيق ${S.settings.commission_pct}% من كل شغلانة بتتقبل، وبتتخصم من رصيدك.</div>
        <label>المبلغ (جنيه)</label><input id="amt" type="number" inputmode="numeric" />
        <label>طريقة التحويل</label>
        <select id="mth"><option>Vodafone Cash</option><option>InstaPay</option><option>Fawry</option></select>
        <label>صورة التحويل</label><input id="shot" type="file" accept="image/*" />
        <button class="btn" id="send">ابعت طلب الشحن</button>
      </div>
      <h2>العمليات</h2><div id="tx"><div class="loading">...</div></div>`);
    const draw = async () => {
      const [{ data: tx }, { data: me }] = await Promise.all([
        sb.from("wallet_tx").select("*").eq("technician_id", p.id).order("created_at", { ascending: false }).limit(50),
        sb.from("profiles").select("wallet_balance").eq("id", p.id).single(),
      ]);
      if (me) { S.profile.wallet_balance = me.wallet_balance; $("#bal").textContent = money(me.wallet_balance); setNav(); }
      const st = { pending: ["تحت المراجعة", "amber"], approved: ["تم", ""], rejected: ["مرفوض", "red"] };
      $("#tx").innerHTML = (tx || []).length ? `<div class="card"><table>${tx.map((t) => `
        <tr><td>${t.type === "topup" ? "شحن" : "عمولة"}</td>
        <td style="direction:ltr;text-align:left;color:${t.amount < 0 ? "var(--red)" : "var(--green)"}">${t.amount > 0 ? "+" : ""}${Number(t.amount)}</td>
        <td><span class="badge ${st[t.status][1]}">${st[t.status][0]}</span></td>
        <td class="muted small">${timeAgo(t.created_at)}</td></tr>`).join("")}</table></div>` : `<div class="card muted">مفيش عمليات لسه.</div>`;
    };
    await draw();
    $("#send").onclick = (e) => run(e.target, async () => {
      const amount = Number($("#amt").value);
      if (!(amount > 0)) throw new Error("اكتب المبلغ");
      if (!$("#shot").files[0]) throw new Error("ارفع صورة التحويل");
      const path = await upload("private", $("#shot").files[0], "topup");
      const { error } = await sb.from("wallet_tx").insert({
        technician_id: p.id, type: "topup", amount, method: $("#mth").value, screenshot_path: path, status: "pending",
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
    render(`<h1>لوحة التحكم</h1>
      <a class="btn light" href="#/admin/stats">📊 الإحصائيات</a>
      <a class="btn light" href="#/admin/reports">⚠️ الشكاوى</a>
      <a class="btn light" href="#/admin/settings">⚙️ الأسعار والعمولة</a>
      <a class="btn light" href="#/profile">👤 حسابي</a>`);
  }

  async function adminTechs() {
    render(`<h1>الصنايعية</h1><div id="list"><div class="loading">...</div></div>`);
    const { data, error } = await sb.from("profiles").select("*").eq("role", "technician").order("created_at", { ascending: false });
    if (error) throw error;
    const order = { pending: 0, approved: 1, blocked: 2 };
    data.sort((a, b) => order[a.status] - order[b.status]);
    const rows = await Promise.all(data.map(async (t) => {
      const [f, b] = await Promise.all([signedUrl(t.id_front_path), signedUrl(t.id_back_path)]);
      const flagged = t.rating_count >= 5 && Number(t.rating_avg) < 3;
      return `<div class="card">
        <div class="row between"><h3>${esc(t.full_name)}</h3><span class="badge ${t.status === "pending" ? "amber" : t.status === "blocked" ? "red" : ""}">${{ pending: "مستني مراجعة", approved: "مفعّل", blocked: "موقوف" }[t.status]}</span></div>
        <div class="muted small">${esc(t.phone)} · ${(t.services || []).map(svc).join(" · ")} · ${esc(t.area)}</div>
        <div class="small">${stars(t.rating_avg, t.rating_count)} · ${t.jobs_count} شغلانة · رصيد ${money(t.wallet_balance)} ${flagged ? `<span class="badge red">تقييم ضعيف</span>` : ""}</div>
        <div class="photos">${f ? `<a href="${f}" target="_blank"><img src="${f}"/></a>` : ""}${b ? `<a href="${b}" target="_blank"><img src="${b}"/></a>` : ""}</div>
        <div class="row" style="margin-top:8px">
          ${t.status !== "approved" ? `<button class="btn small st" data-id="${t.id}" data-s="approved">تفعيل ✅</button>` : ""}
          ${t.status !== "blocked" ? `<button class="btn red small st" data-id="${t.id}" data-s="blocked">إيقاف</button>` : ""}
          <a class="btn light small" href="tel:${esc(t.phone)}">📞</a>
        </div></div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="card muted">مفيش صنايعية لسه.</div>`;
    $$(".st").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("profiles").update({ status: b.dataset.s }).eq("id", b.dataset.id);
      if (error) throw error;
      toast("اتحدث ✅");
      adminTechs();
    })));
  }

  async function adminTopups() {
    render(`<h1>طلبات الشحن</h1><div id="list"><div class="loading">...</div></div>`);
    const { data, error } = await sb.from("wallet_tx").select("*").eq("type", "topup").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const techs = await profilesMap(data.map((t) => t.technician_id));
    data.sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0));
    const rows = await Promise.all(data.map(async (t) => {
      const u = await signedUrl(t.screenshot_path);
      return `<div class="card">
        <div class="row between"><h3>${esc((techs[t.technician_id] || {}).full_name || "")}</h3><span class="price">${money(t.amount)}</span></div>
        <div class="muted small">${esc(t.method)} · ${timeAgo(t.created_at)} · ${{ pending: "مستني", approved: "اتقبل", rejected: "اترفض" }[t.status]}</div>
        ${u ? `<div class="photos"><a href="${u}" target="_blank"><img src="${u}"/></a></div>` : ""}
        ${t.status === "pending" ? `<div class="row" style="margin-top:8px">
          <button class="btn small rv" data-id="${t.id}" data-a="1">قبول ✅</button>
          <button class="btn red small rv" data-id="${t.id}" data-a="0">رفض</button></div>` : ""}
      </div>`;
    }));
    $("#list").innerHTML = rows.join("") || `<div class="card muted">مفيش طلبات شحن.</div>`;
    $$(".rv").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.rpc("review_topup", { p_tx: b.dataset.id, p_approve: b.dataset.a === "1" });
      if (error) throw error;
      toast("تم ✅");
      adminTopups();
    })));
  }

  async function adminRequests() {
    render(`<h1>كل الطلبات</h1><div id="list"><div class="loading">...</div></div>`);
    const draw = async () => {
      const { data, error } = await sb.from("requests").select("*").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      const ppl = await profilesMap(data.flatMap((r) => [r.customer_id, r.technician_id]));
      $("#list").innerHTML = data.map((r) => `<div class="card">
        <div class="row between"><h3>${svc(r.service)}</h3>${badge(r.status)}</div>
        <div class="small">${esc(r.description).slice(0, 90)}</div>
        <div class="muted small">👤 ${esc((ppl[r.customer_id] || {}).full_name || "")} ${r.technician_id ? `· 👷 ${esc((ppl[r.technician_id] || {}).full_name || "")}` : ""} · ${timeAgo(r.created_at)}</div>
        <div class="small">السعر: ${money(r.final_price || r.offered_price)} ${r.commission ? `· العمولة: ${money(r.commission)}` : ""}</div>
      </div>`).join("") || `<div class="card muted">مفيش طلبات.</div>`;
    };
    await draw();
    listen("allreq", "requests", null, () => draw().catch(console.error));
  }

  async function adminReports() {
    render(`<h1>الشكاوى</h1><div id="list"><div class="loading">...</div></div>`);
    const { data, error } = await sb.from("reports").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const ppl = await profilesMap(data.map((r) => r.reporter_id));
    $("#list").innerHTML = data.map((r) => `<div class="card">
      <div class="row between"><h3>${esc((ppl[r.reporter_id] || {}).full_name || "")}</h3><span class="badge ${r.status === "open" ? "amber" : ""}">${r.status === "open" ? "مفتوحة" : "اتقفلت"}</span></div>
      <div>${esc(r.body)}</div>
      <div class="muted small">${esc((ppl[r.reporter_id] || {}).phone || "")} · ${timeAgo(r.created_at)}</div>
      ${r.status === "open" ? `<button class="btn light small close" data-id="${r.id}" style="margin-top:8px">قفل الشكوى</button>` : ""}
    </div>`).join("") || `<div class="card muted">مفيش شكاوى 🎉</div>`;
    $$(".close").forEach((b) => (b.onclick = () => run(b, async () => {
      const { error } = await sb.from("reports").update({ status: "closed" }).eq("id", b.dataset.id);
      if (error) throw error;
      adminReports();
    })));
  }

  async function adminSettings() {
    await loadSettings();
    // real average of agreed prices over the last 30 days, per job type
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data: recent } = await sb.from("requests").select("job_type_id,final_price").not("final_price", "is", null).gte("created_at", since).limit(5000);
    const avg = {};
    (recent || []).forEach((r) => { (avg[r.job_type_id] = avg[r.job_type_id] || []).push(Number(r.final_price)); });
    const st = S.settings;
    render(`<h1>الأسعار والعمولة</h1>
      <div class="card">
        <label>نسبة العمولة من الصنايعي %</label><input id="pct" type="number" value="${st.commission_pct}" />
        <label>خصم سعر التطبيق عن سعر السوق %</label><input id="disc" type="number" value="${st.discount_pct}" />
        <label>أقل سعر يقدر الزبون يقترحه (% من سعر التطبيق)</label><input id="minp" type="number" value="${st.min_offer_pct}" />
        <div class="muted small">مثال: سعر السوق 200، والخصم 10% ⇐ سعر التطبيق 180. ولو الحد الأدنى 90% ⇐ الزبون ميقدرش يقترح أقل من 162. والصنايعي ميقدرش يعرض أكتر من 200.</div>
      </div>
      <h2>أسعار السوق لكل شغلانة (مصنعية بس)</h2>
      <div class="muted small" style="margin-bottom:8px">"المتوسط الفعلي" = متوسط الأسعار اللي اتفق عليها في التطبيق آخر 30 يوم. استخدميه عشان تحدّثي سعر السوق.</div>
      ${Object.keys(SERVICES).map((k) => `<div class="card"><h3>${svc(k)}</h3>
        <table>${S.jobTypes.filter((j) => j.service === k).map((j) => {
          const a = avg[j.id]; const m = a ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
          return `<tr>
            <td>${esc(j.name_ar)}<div class="muted small">${m ? `المتوسط الفعلي: ${money(m)} (${a.length} شغلانة)` : "لسه مفيش شغلانات"} · سعر التطبيق: ${money(appPrice(Number(j.market_price)))}</div></td>
            <td style="width:110px"><input type="number" class="mp" data-id="${j.id}" value="${Number(j.market_price)}" /></td>
            <td style="width:40px"><input type="checkbox" class="act" data-id="${j.id}" ${j.active ? "checked" : ""} title="متاح" /></td>
          </tr>`;
        }).join("")}</table>
        <div class="row" style="margin-top:8px">
          <input class="grow" id="nn-${k}" placeholder="شغلانة جديدة" />
          <input style="width:100px" id="np-${k}" type="number" placeholder="السعر" />
          <button class="btn small light add" data-s="${k}">إضافة</button>
        </div></div>`).join("")}
      <button class="btn" id="save">حفظ كل التعديلات</button>`);
    $$(".add").forEach((b) => (b.onclick = () => run(b, async () => {
      const k = b.dataset.s, name_ar = $("#nn-" + k).value.trim(), market_price = Number($("#np-" + k).value);
      if (!name_ar || !(market_price > 0)) throw new Error("اكتب اسم الشغلانة وسعرها");
      const { error } = await sb.from("job_types").insert({ service: k, name_ar, market_price, sort: 50 });
      if (error) throw error;
      toast("اتضافت ✅");
      adminSettings();
    })));
    $("#save").onclick = (e) => run(e.target, async () => {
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
    render(`<h1>الإحصائيات</h1><div id="k" class="loading">...</div>`);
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
      ["كل الطلبات", (reqs || []).length], ["شغلانات اتفق عليها", agreed.length],
      ["عمولة النهارده", money(sum(tday, "commission"))], ["عمولة الشهر", money(sum(tmon, "commission"))],
      ["قيمة الشغل الشهر ده", money(sum(tmon, "final_price"))], ["إجمالي العمولة", money(sum(agreed, "commission"))],
      ["صنايعية مفعّلين", techs || 0], ["زباين", custs || 0],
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
      // defer: calling supabase inside this callback can deadlock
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
