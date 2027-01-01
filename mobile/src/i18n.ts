import AR from "./ar.json";

// Formal Modern Standard Arabic, shared with the web app (ar.json is exported from the web i18n.js).
const EXTRA: Record<string, string> = {
  e_login: "كلمة المرور غير صحيحة",
  e_net: "تعذّر الاتصال. تحقّق من الإنترنت وحاول مرة أخرى",
  acc_c: "حساب عميل",
  acc_t: "حساب فني",
  preview_title: "نسخة تجريبية من التطبيق",
  preview_body: "تم تسجيل الدخول بنجاح إلى قاعدة البيانات نفسها التي يعمل عليها الموقع. شاشات الفني قيد البناء.",
  hello_c: "مرحبًا،",
  verified_full: "فنيون موثّقون",
  req_sent: "تم إرسال طلبك",
  req_sent_sub: "نرسل طلبك الآن إلى الفنيين القريبين، وستصلك عروضهم خلال دقائق.",
  offers_soon: "شاشة العروض المباشرة قيد البناء، وستظهر هنا في التحديث القادم.",
  back_home: "العودة إلى الرئيسية",
  home_short: "الرئيسية",
  loc_denied: "اسمح للتطبيق بالوصول إلى موقعك، أو حرّك الخريطة يدويًا",
  my_location: "موقعي",
  choose_job_first: "اختر نوع الخدمة لعرض السعر",
  photos_max: "حتى 3 صور",
  price_after_choice: "السعر",
  remove: "حذف",
  confirm: "تأكيد",
  assigned_title: "تم الاتفاق مع الفني",
  assigned_sub: "سيتواصل معك الفني. شاشة التتبع المباشر والمحادثة قيد البناء وستظهر في التحديث القادم.",
  job_title: "عمل جديد",
  job_soon: "شاشة تنفيذ العمل (التتبع والمحادثة والقطع) قيد البناء وستظهر في التحديث القادم.",
  finish_onb_web: "أكمل تسجيلك كفني ورفع صور البطاقة من الموقع inwork.vercel.app، ثم ارجع إلى التطبيق.",
  loc_needed: "نحتاج إلى موقعك لإظهار الطلبات القريبة منك",
  offer_ended_short: "انتهت مدته",
};
const DICT: Record<string, string> = { ...(AR as Record<string, string>), ...EXTRA };

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const num = (n: number | string) => {
  const v = Math.round(Number(n || 0));
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return (v < 0 ? "-" : "") + s.replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
};
export const numD = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

export function t(key: string, params?: Record<string, string | number>): string {
  let s = DICT[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
export const money = (n: number) => `${num(n)} ${t("currency")}`;

const AR_CNT: Record<string, string[]> = {
  days: ["يوم واحد", "يومان", "{n} أيام", "{n} يومًا"],
  years: ["سنة واحدة", "سنتان", "{n} سنوات", "{n} سنة"],
  techs: ["فني واحد متاح", "فنيان متاحان", "{n} فنيين متاحين", "{n} فنيًا متاحًا"],
  done: ["طلب واحد مكتمل", "طلبان مكتملان", "{n} طلبات مكتملة", "{n} طلبًا مكتملًا"],
  cancels: ["ألغى مرة واحدة بعد الاتفاق", "ألغى مرتين بعد الاتفاق", "ألغى {n} مرات بعد الاتفاق", "ألغى {n} مرة بعد الاتفاق"],
  devices: ["جهاز واحد", "جهازان", "{n} أجهزة", "{n} جهازًا"],
  offers: ["عرض واحد", "عرضان", "{n} عروض", "{n} عرضًا"],
  reqs: ["طلب واحد", "طلبان", "{n} طلبات", "{n} طلبًا"],
  items: ["بند واحد", "بندان", "{n} بنود", "{n} بندًا"],
};
export const cnt = (key: string, n: number) => {
  n = Math.round(Number(n) || 0);
  const f = AR_CNT[key];
  const w = n === 1 ? f[0] : n === 2 ? f[1] : n >= 3 && n <= 10 ? f[2] : f[3];
  return w.replace("{n}", num(n));
};
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const fmtDate = (d: Date | string) => { const x = new Date(d); return `${num(x.getDate())} ${MONTHS[x.getMonth()]} ${numD(x.getFullYear())}`; };
export const monthYear = (d: Date | string) => { const x = new Date(d); return `${MONTHS[x.getMonth()]} ${numD(x.getFullYear())}`; };
export const timeAgo = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "الآن";
  if (m < 60) return `منذ ${num(m)} ${m >= 3 && m <= 10 ? "دقائق" : "دقيقة"}`;
  const h = Math.round(m / 60);
  if (h < 24) return h === 1 ? "منذ ساعة" : h === 2 ? "منذ ساعتين" : `منذ ${num(h)} ${h <= 10 ? "ساعات" : "ساعة"}`;
  const d = Math.round(h / 24);
  if (d < 30) return d === 1 ? "منذ يوم" : d === 2 ? "منذ يومين" : `منذ ${num(d)} ${d <= 10 ? "أيام" : "يومًا"}`;
  return fmtDate(iso);
};
export const minW = (n: number) => (n >= 3 && n <= 10 ? "دقائق" : "دقيقة");
export const nJobs = (n: number) => { n = Number(n) || 0; return n === 0 ? "لا أعمال بعد" : n === 1 ? "عمل واحد" : n === 2 ? "عملان" : n <= 10 ? `${num(n)} أعمال` : `${num(n)} عملًا`; };
export const nServices = (n: number) => (n === 1 ? "خدمة واحدة" : n === 2 ? "خدمتان" : n <= 10 ? `${num(n)} خدمات` : `${num(n)} خدمة`);

// legacy export used by the sign-in screen
export const T = new Proxy({} as Record<string, string>, { get: (_o, k: string) => t(k) });

export function friendlyError(e: any): string {
  const m = String(e?.message || e || "");
  if (/Invalid login credentials/i.test(m)) return t("e_login");
  let x: RegExpMatchArray | null;
  if (/already registered|already exists/i.test(m)) return t("e_exists");
  if (/offers_one_pending|duplicate key.*offer/i.test(m)) return t("e_dup_offer");
  if (/OFFER_EXPIRED/.test(m)) return t("e_expired");
  if ((x = m.match(/PRICE_TOO_LOW:(\d+)/))) return t("e_low", { n: money(Number(x[1])) });
  if ((x = m.match(/PRICE_ABOVE_MARKET:(\d+)/))) return t("e_high", { n: money(Number(x[1])) });
  if ((x = m.match(/QTY_RANGE:(\d+)/))) return t("qty_e_range", { n: num(Number(x[1])) });
  if (/QTY_PENDING/.test(m)) return t("qty_gate");
  if (/SCOPE_REASON/.test(m)) return t("scope_e_reason");
  if (/AGREE_PENDING/.test(m)) return t("e_agree_pending");
  if (/ARRIVE_FIRST/.test(m)) return t("e_arrive_first");
  if (/TOO_FAR/.test(m)) return t("e_too_far");
  if (/AREA_UNAVAILABLE/.test(m)) return t("e_area_na");
  if (/WARRANTY_OPEN|reports_one_open_warranty/.test(m)) return t("e_w_open");
  if (/WARRANTY_ENDED/.test(m)) return t("e_w_ended");
  if (/NO_ACCOUNT/.test(m)) return t("rst_none");
  if (/TOO_MANY/.test(m)) return t("e_too_many");
  if (/WORK_PHOTOS/.test(m)) return t("e_work", { n: num(3) });
  if (/MEDIA_REQUIRED/.test(m)) return t("e_media");
  if (/SCOPE_LINES/.test(m)) return t("e_scope_lines");
  if (/TECH_BALANCE/.test(m)) return t("e_tech_bal");
  if (/PARTS_PENDING/.test(m)) return t("e_parts_pending");
  if (/CANNOT_CANCEL/.test(m)) return t("e_cannot_cancel");
  if (/ACTIVE_JOB/.test(m)) return t("e_active_job");
  if (/NOT_ALLOWED|BAD_STATUS|row-level security/i.test(m)) return t("e_not_allowed");
  if (/REQUEST_CLOSED|OFFER_UNAVAILABLE|OFFER_NOT_FOUND/.test(m)) return t("e_closed");
  if (/JOB_/.test(m)) return t("e_job");
  if (/network|fetch|Failed to fetch/i.test(m)) return t("e_net");
  return m || t("e_net");
}
