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
};
const DICT: Record<string, string> = { ...(AR as Record<string, string>), ...EXTRA };

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const num = (n: number | string) => {
  const v = Math.round(Number(n || 0));
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return (v < 0 ? "-" : "") + s.replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
};
export const numD = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

export function t(key: string, params?: Record<string, string | number>): string {
  let s = DICT[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
export const money = (n: number) => `${num(n)} ${t("currency")}`;

const AR_CNT: Record<string, string[]> = {
  devices: ["جهاز واحد", "جهازان", "{n} أجهزة", "{n} جهازًا"],
  offers: ["عرض واحد", "عرضان", "{n} عروض", "{n} عرضًا"],
  reqs: ["طلب واحد", "طلبان", "{n} طلبات", "{n} طلبًا"],
};
export const cnt = (key: string, n: number) => {
  n = Math.round(Number(n) || 0);
  const f = AR_CNT[key];
  const w = n === 1 ? f[0] : n === 2 ? f[1] : n >= 3 && n <= 10 ? f[2] : f[3];
  return w.replace("{n}", num(n));
};
export const nServices = (n: number) => (n === 1 ? "خدمة واحدة" : n === 2 ? "خدمتان" : n <= 10 ? `${num(n)} خدمات` : `${num(n)} خدمة`);

// legacy export used by the sign-in screen
export const T = new Proxy({} as Record<string, string>, { get: (_o, k: string) => t(k) });

export function friendlyError(e: any): string {
  const m = String(e?.message || e || "");
  if (/Invalid login credentials/i.test(m)) return t("e_login");
  if (/network|fetch|Failed to fetch/i.test(m)) return t("e_net");
  return m || t("e_net");
}
