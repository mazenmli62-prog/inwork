import { useEffect, useMemo, useRef, useState } from "react";
import { IncExc, QuoteCard } from "../ui/agree";
import { ActivityIndicator, AppState, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { sb } from "../supabase";
import {
  JobType, Line, SLOTS, WHENS, factorMult, suggestFromText, fairMarket, uLabel, shownMarket, isCount, isMultiJob, jobType, jtFactors, optIdx, qLabel, slotOpen,
  store, svcName, todayOver, unitOf, unitsMarket, unitRate as unitRateOf, hasArea, shortName, itemsMarket, lineSpec, profilesMap, isQuote, fromPrice,
} from "../data";
import { cnt, friendlyError, money, numD, t } from "../i18n";
import type { NearPro } from "../ui/NearMap";
import { C, R, rtl, row } from "../theme";
import { Button, Chip, ErrorNote, Field, Segmented, Stepper } from "../ui/kit";
import { Icon, SvcIcon } from "../ui/svc";
import { Avatar } from "../ui/live";
import MapPick, { LatLng, MapPickHandle } from "../ui/MapPick";

const CAIRO: LatLng = { lat: 30.0444, lng: 31.2357 };
type Addr = { id: string; label?: string; address: string; lat: number; lng: number };

export default function NewRequest() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { service, job, tech } = useLocalSearchParams<{ service: string; job?: string; tech?: string }>();
  // "order the same technician again": the request reaches this pro first, then everyone nearby after 2 minutes
  const [prefTech, setPrefTech] = useState<any>(null);
  useEffect(() => {
    if (!tech) return;
    profilesMap([tech]).then((m: any) => { const p = m[tech]; if (p && (p.services || []).includes(service)) setPrefTech(p); }).catch(() => {});
  }, [tech, service]);
  const jobs = useMemo(() => store.jobTypes.filter((j) => j.service === service && j.active), [service]);
  const multiJobs = useMemo(() => jobs.filter(isMultiJob), [jobs]);
  const isMulti = (j?: JobType) => !!j && multiJobs.length > 1 && multiJobs.includes(j);

  const [jt, setJt] = useState<JobType | undefined>();
  // plumbing, electrical, carpentry: the customer picks an inspection (one fixed fee) or a technician's day (priced by area)
  const quoteJob = jobs.find(isQuote);
  const quoteSvc = isQuote(jt);
  // few items: shown as large cards with their price
  const bigCards = !!quoteJob || service === "cleaning";
  // trades priced by area (compound / residential): asked once at the top, applied to every item
  const areaSvc = useMemo(() => jobs.some(hasArea), [jobs]);
  const [area, setArea] = useState<number | null>(null);
  // several items in one request (e.g. floor tiles + skirting), one total
  const [basket, setBasket] = useState<Line[]>([]);
  const lastPick = useRef<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [unsure, setUnsure] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [units, setUnits] = useState<Line[] | null>(null);
  const [when, setWhen] = useState<string>(todayOver() ? "tomorrow" : "today");
  const [slot, setSlot] = useState<string | null>("any");
  const [desc, setDesc] = useState("");
  const [brand, setBrand] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [video, setVideo] = useState<{ uri: string; mime?: string; sec?: number } | null>(null);
  const [center, setCenter] = useState<LatLng>(CAIRO);
  const [located, setLocated] = useState(false);
  const [street, setStreet] = useState("");
  const [streetEdited, setStreetEdited] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const [details, setDetails] = useState("");
  const [addrs, setAddrs] = useState<Addr[]>([]);
  const [fromSaved, setFromSaved] = useState<string | null>(null);
  const [saveAddr, setSaveAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const mapRef = useRef<MapPickHandle>(null);
  const scrollRef = useRef<any>(null);
  const geoN = useRef(0);
  // available technicians of the chosen trade near the pin (approximate positions), refreshed as the pin moves
  const [near, setNear] = useState<NearPro[] | null>(null);
  const nearKey = `${service}|${jt?.id ?? ""}|${center.lat.toFixed(3)}|${center.lng.toFixed(3)}`;
  useEffect(() => {
    if (!located) return;
    let live = true;
    const tm = setTimeout(() => {
      sb.rpc("nearby_pros", { p_service: service, p_job: jt?.id ?? null, p_lat: center.lat, p_lng: center.lng })
        .then(({ data }) => { if (live) setNear(Array.isArray(data) ? data.map((x: any) => ({ lat: Number(x.lat), lng: Number(x.lng), km: Number(x.km) })) : []); }, () => {});
    }, 600);
    return () => { live = false; clearTimeout(tm); };
  }, [nearKey, located]);

  // choose a job (also used for the "popular" shortcut that opens a job directly)
  const pick = (j: JobType) => {
    // keep the area, and carry choices such as the tile type over by their label
    const a: Record<string, number> = {};
    for (const f of jtFactors(j)) {
      if (f.k === "AREA") { if (area != null) a.AREA = area; continue; }
      const lbl = lastPick.current[f.k]; const i = lbl ? f.o.findIndex((o) => o.ar === lbl) : -1;
      if (i >= 0) a[f.k] = i;
    }
    setJt(j); setAnswers(a); setUnsure(false);
    const u = unitOf(j);
    setQty(u === "m2" ? 10 : u === "m" ? 5 : 1);
    if (isMulti(j)) setUnits((prev) => (prev ? [{ ...prev[0], j: j.id }, ...prev.slice(1)] : [{ j: j.id, a: {} }]));
    else setUnits(null);
  };
  // items suggested from the description (free, rule-based); the customer taps one to apply it
  const sugg = useMemo(() => suggestFromText(desc, service).filter((x) => !(jt?.id === x.j.id && (units ? true : qty === x.qty))), [desc, service, jt?.id, qty, units]);
  const applySugg = (x: { j: JobType; qty: number }) => { pick(x.j); if (!isMulti(x.j)) setQty(x.qty); };
  useEffect(() => { const pre = (job ? jobs.find((j) => j.id === Number(job)) : undefined) || (quoteJob && jobs.length === 1 ? quoteJob : undefined); if (pre) pick(pre); }, []);

  // location: ask once, then the customer fine-tunes by moving the map
  // when it cannot be found, the map says why instead of staying on central Cairo without a word
  const [locState, setLocState] = useState<"busy" | "ok" | "denied" | "off" | "fail">("busy");
  const chosen = useRef(false);   // the customer moved the map or picked a saved address: do not move it by itself
  const locN = useRef(0);
  const locate = async (silent: boolean) => {
    const n = ++locN.current;
    if (!silent) chosen.current = false;
    const go = (p: Location.LocationObject) => {
      if (n !== locN.current || chosen.current) return;
      const ll = { lat: p.coords.latitude, lng: p.coords.longitude };
      setCenter(ll); setLocated(true); setFromSaved(null); setLocState("ok"); mapRef.current?.goTo(ll);
    };
    setLocState("busy");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (n !== locN.current) return;
      if (status !== "granted") { setLocState("denied"); return; }
      if (Platform.OS !== "web" && !(await Location.hasServicesEnabledAsync())) { if (n === locN.current) setLocState("off"); return; }
      // the phone's last known place first (fast), then the exact one
      const last = Platform.OS === "web" ? null : await Location.getLastKnownPositionAsync({ maxAge: 5 * 60e3, requiredAccuracy: 300 }).catch(() => null);
      if (last) go(last);
      const p = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null),
        new Promise<null>((done) => setTimeout(() => done(null), 15000)),
      ]);
      if (p) go(p);
      else if (!last && n === locN.current) setLocState("fail");
    } catch { if (n === locN.current) setLocState("fail"); }
  };
  // back from the phone's settings: try again
  const locRef = useRef(locState); locRef.current = locState;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active" || chosen.current || (locRef.current !== "denied" && locRef.current !== "off")) return;
      Location.getForegroundPermissionsAsync().then((x) => { if (x.status === "granted") locate(true); }).catch(() => {});
    });
    return () => sub.remove();
  }, []);
  const locFix = async () => {
    if (locState === "denied" && Platform.OS !== "web") {
      const { canAskAgain } = await Location.getForegroundPermissionsAsync().catch(() => ({ canAskAgain: false }));
      if (!canAskAgain) { Linking.openSettings().catch(() => {}); return; }
    }
    locate(false);
  };
  useEffect(() => {
    locate(true);
    if (store.profile) sb.from("addresses").select("*").eq("user_id", store.profile.id).order("created_at", { ascending: false })
      .then(({ data }) => setAddrs((data as Addr[]) || []));
  }, []);

  // street name from the pin; the customer adds building, floor and flat
  useEffect(() => {
    if (!located || streetEdited || fromSaved || Platform.OS === "web") return;
    const n = ++geoN.current;
    const tm = setTimeout(async () => {
      setGeoBusy(true);
      try {
        const [a] = await Location.reverseGeocodeAsync({ latitude: center.lat, longitude: center.lng });
        const parts = a ? [a.street || a.name, a.district, a.subregion || a.city].filter(Boolean) as string[] : [];
        const uniq = parts.filter((x, i) => parts.indexOf(x) === i);
        if (n === geoN.current && uniq.length) setStreet(uniq.join("، "));
      } catch { /* the customer can type it */ }
      if (n === geoN.current) setGeoBusy(false);
    }, 700);
    return () => clearTimeout(tm);
  }, [center.lat, center.lng, located]);

  const curLine: Line | null = jt && !units ? { j: jt.id, a: answers, q: unitOf(jt) === "job" ? 1 : qty } : null;
  const allLines: Line[] = basket.length ? [...basket, ...(curLine ? [curLine] : [])] : [];
  const hasSel = !!jt || basket.length > 0;
  // a photo or a video is required unless every chosen item has nothing to film (e.g. a day labourer)
  const needMedia = (allLines.length ? allLines.map((l) => jobType(l.j)) : jt ? [jt] : []).some((j) => j && j.media_required !== false) || !hasSel;
  const needArea = areaSvc && area == null && !quoteSvc;
  const price = allLines.length ? itemsMarket(allLines, when) : jt ? (units ? unitsMarket(units, when) : fairMarket(jt, qty, answers, when)) : 0;
  const setAnswer = (k: string, i: number) => { setAnswers((a) => ({ ...a, [k]: i })); const f = jtFactors(jt).find((x) => x.k === k); if (f) lastPick.current[k] = f.o[i].ar; };
  // an item priced for one area only (e.g. compound prices set, residential not yet) can't be ordered in the other
  const areaOff = (j?: JobType, a: number | null = area) => { if (!j || a == null) return false; const f = jtFactors(j).find((x) => x.k === "AREA"); return !!f && a >= f.o.length; };
  const chooseArea = (i: number) => {
    setArea(i); setAnswers((a) => ({ ...a, AREA: i }));
    setBasket((b) => b.filter((l) => !areaOff(jobType(l.j), i)).map((l) => ({ ...l, a: { ...l.a, AREA: i } })));
    if (areaOff(jt, i)) { setJt(undefined); setAnswers({}); }
  };
  const addItem = () => { if (!curLine) return; setBasket((b) => [...b, curLine]); setJt(undefined); setAnswers({}); setQty(1); setUnsure(false); };
  const market = shownMarket(price);
  // unknown quantity: the price is per unit, measured at the inspection; declining then costs only the inspection fee
  const measured = !!(jt && !units && unitOf(jt) !== "job" && unsure && !basket.length);
  const unitRate = jt ? unitRateOf(jt, answers) : 0;
  const inspFee = Math.min(Number(store.settings.inspection_fee ?? 150), price);
  const openSlots = SLOTS.filter((k) => slotOpen(k, when));
  useEffect(() => { if (slot && !openSlots.includes(slot as any)) setSlot(openSlots[0] || null); }, [when]);

  // a short video of the problem (up to 30 seconds), recorded now or picked from the gallery
  const takeVideo = async (camera: boolean) => {
    setErr(null);
    if (camera) { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { setErr(t("e_camera")); return; } }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["videos"], videoMaxDuration: 30, videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    const sec = a.duration ? Math.round(a.duration / 1000) : undefined;
    if (sec && sec > 32) { setErr(t("e_video_long")); return; }
    if (a.fileSize && a.fileSize > 50 * 1024 * 1024) { setErr(t("e_video_big")); return; }
    setVideo({ uri: a.uri, mime: a.mimeType || "video/mp4", sec });
  };
  const uploadVideo = async () => {
    if (!video) return null;
    const buf = await (await fetch(video.uri)).arrayBuffer();
    const ext = /quicktime/.test(video.mime || "") ? "mov" : "mp4";
    const path = `${store.profile!.id}/${Date.now()}.${ext}`;
    const { error } = await sb.storage.from("videos").upload(path, buf, { contentType: video.mime || "video/mp4" });
    if (error) throw error;
    return path;
  };
  const addPhoto = async () => {
    if (photos.length >= 3) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: 3 - photos.length, quality: 0.8 });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets.map((a) => a.uri)].slice(0, 3));
  };

  const upload = async (uri: string, i: number) => {
    const small = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1280 } }], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
    const buf = await (await fetch(small.uri)).arrayBuffer();
    const path = `${store.profile!.id}/${Date.now()}_p${i}.jpg`;
    const { error } = await sb.storage.from("photos").upload(path, buf, { contentType: "image/jpeg" });
    if (error) throw error;
    return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
  };

  const send = async () => {
    setErr(null);
    try {
      if (!jt && !basket.length) throw new Error(t("e_job"));
      if (area == null && !quoteSvc) throw new Error(t("e_area"));
      if (needMedia && !photos.length && !video) throw new Error(t("e_media"));
      if (!located && !fromSaved) throw new Error(t("e_loc"));
      if (when !== "now" && !slot) throw new Error(t("e_slot"));
      const s = street.trim(), d = details.trim();
      if (!s && !d) throw new Error(t("e_addr"));
      if (!d && !fromSaved) throw new Error(t("e_details"));
      setBusy(true);
      const typed = desc.trim();
      const extra = unsure && !units ? ` (${t("qty_unsure_tag")})` : "";
      const what = allLines.length ? allLines.map((l) => shortName(jobType(l.j))).join(" + ") : units ? "" : jt!.name_ar;
      const description = ((brand.trim() ? `${t("brand_tag")}: ${brand.trim()}. ` : "") + (typed || what) + extra).trim();
      const address = [s, d].filter(Boolean).join("، ");
      const urls: string[] = [];
      for (let i = 0; i < photos.length; i++) urls.push(await upload(photos[i], i));
      const videoPath = await uploadVideo();
      const rowData: Record<string, any> = {
        customer_id: store.profile!.id, service, job_type_id: allLines.length ? allLines[0].j : units ? units[0].j : jt!.id, description, photos: urls,
        quantity: allLines.length ? allLines.length : units ? units.length : qty, answers: allLines.length ? allLines[0].a : units ? units[0].a : answers,
        lines: allLines.length ? allLines.map((l) => ({ j: l.j, a: l.a, q: l.q })) : units ? units.map((u) => ({ j: u.j, a: u.a })) : null,
        lat: center.lat, lng: center.lng, address, when_text: when, time_slot: when === "now" ? null : slot,
        offered_price: quoteSvc ? Number(jt!.market_price) : price, use_credit: false, qty_unsure: measured, in_compound: quoteSvc ? null : area === 0, video_path: videoPath, ...(prefTech ? { preferred_tech: prefTech.id } : {}),
      };
      const { data, error } = await sb.from("requests").insert(rowData).select().single();
      if (error) throw error;
      if (saveAddr) await sb.from("addresses").insert({ user_id: store.profile!.id, label: addrLabel.trim(), address, lat: center.lat, lng: center.lng });
      router.replace({ pathname: "/req/[id]", params: { id: data.id } });
    } catch (e) {
      setErr(friendlyError(e));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    } finally { setBusy(false); }
  };

  const u = unitOf(jt);
  const jobDesc = jt?.desc_ar || "";
  // the first question for every priced item: index 0 = inside a compound, 1 = residential area (same order as the AREA price option)
  const areaBlock = (
    <>
      <Text style={st.label}>{t("area_q")}</Text>
      <Segmented value={area == null ? "" : String(area)} onChange={(v) => chooseArea(Number(v))}
        options={[{ value: "1", label: t("area_res") }, { value: "0", label: t("area_cmp") }]} />
    </>
  );
  const setUnit = (i: number, patch: Partial<Line>) => setUnits((us) => {
    if (!us) return us;
    return us.map((x, k) => (k === i ? { ...x, ...patch, a: patch.a ? { ...x.a, ...patch.a } : patch.j ? {} : x.a } : x));
  });
  const setUnitJob = (i: number, j: number) => { setUnit(i, { j }); if (i === 0) setJt(jobType(j)); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View>
        <MapPick ref={mapRef} start={CAIRO} height={260 + insets.top} pins={near || []} onMove={(p) => setCenter(p)} onUserMove={() => { chosen.current = true; setLocated(true); setFromSaved(null); setStreetEdited(false); }} />
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={[st.backPill, { top: insets.top + 10, right: 14 }]} hitSlop={6} accessibilityRole="button" accessibilityLabel={t("back_home")}>
          <Icon name="arrow-right" size={20} color={C.ink} />
          <Text style={st.backText}>{t("home_short")}</Text>
        </Pressable>
        <Pressable onPress={() => locate(false)} style={[st.round, { bottom: 34, left: 14 }]} hitSlop={6} accessibilityLabel={t("my_location")}>
          <Icon name="crosshairs-gps" size={22} color={C.ink} />
        </Pressable>
        {!located && (
          <Pressable onPress={locState === "busy" ? undefined : locFix} style={[st.nearPill, { bottom: 36, right: 14, left: 66 }]} accessibilityRole="button">
            {locState === "busy" ? <ActivityIndicator size="small" color={C.brand} /> : <Icon name="map-marker-alert-outline" size={18} color={C.danger} />}
            <Text style={st.nearPillText}>{t(locState === "busy" || locState === "ok" ? "loc_busy" : "loc_" + locState)}</Text>
          </Pressable>
        )}
        {located && (
          <View pointerEvents="none" style={[st.nearPill, { bottom: 36, right: 14, left: 66 }]}>
            <Icon name="account-hard-hat" size={16} color={near && near.length ? C.brandDark : C.muted} />
            <Text style={st.nearPillText} numberOfLines={2}>
              {near == null ? t("near_pre_looking")
                : near.length === 1 ? t("near_pre_one", { k: numD(near[0].km) })
                : near.length > 1 ? t("near_pre", { c: cnt("techs", near.length), k: numD(near[0].km) })
                : t("near_pre_none")}
            </Text>
          </View>
        )}
      </View>

      <ScrollView ref={scrollRef} style={st.sheet} contentContainerStyle={{ padding: 18, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <View style={st.head}>
          <SvcIcon k={service} size={42} />
          <Text style={st.title}>{svcName(service)}</Text>
          {service !== "cleaning" && (!quoteJob || (!!jt && !quoteSvc)) && <View style={st.guar}><Icon name="shield-check" size={14} color={C.brandDark} /><Text style={st.guarText}>{t("guarantee")}</Text></View>}
        </View>
        {prefTech && (
          <View style={st.rebook}>
            <Avatar p={prefTech} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={st.rebookName}>{prefTech.full_name}</Text>
              <Text style={st.rebookSub}>{t("rebook_with", { n: String(prefTech.full_name || "").split(" ")[0] })}</Text>
            </View>
            <Pressable onPress={() => setPrefTech(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("rebook_any")}><Icon name="close" size={20} color={C.muted} /></Pressable>
          </View>
        )}

        {addrs.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, transform: [{ scaleX: -1 }] }} contentContainerStyle={{ gap: 8 }}>
            {addrs.map((a) => (
              <View key={a.id} style={{ transform: [{ scaleX: -1 }] }}>
                <Chip label={`⌂ ${a.label || a.address.slice(0, 18)}`} on={fromSaved === a.id}
                  onPress={() => { chosen.current = true; setFromSaved(a.id); setStreet(a.address); setDetails(""); setLocated(true); mapRef.current?.goTo({ lat: a.lat, lng: a.lng }); }} />
              </View>
            ))}
          </ScrollView>
        )}
        <Text style={st.hint}>{t("move_map")}</Text>

        {!bigCards ? areaBlock : (
          <>
            {!quoteJob && areaBlock}
            <Text style={st.label}>{t("q_pick")}</Text>
            <View style={{ gap: 10, marginTop: 8 }}>
              {jobs.map((j) => {
                const on = jt?.id === j.id, q = isQuote(j);
                return (
                  <Pressable key={j.id} onPress={() => pick(j)} style={[st.opt, on && st.cardOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                    <View style={[st.optIc, on && { backgroundColor: "#fff" }]}><Icon name={(q ? "clipboard-search-outline" : unitOf(j) === "day" ? "calendar-clock" : /فيلا/.test(j.name_ar) ? "home-city-outline" : "home-outline") as any} size={24} color={on ? C.brandDark : C.muted} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.optT, on && { color: C.brandDark }]}>{j.name_ar}</Text>
                      <Text style={st.cardS}>{t(q ? "q_opt_s" : unitOf(j) === "day" ? "day_opt_s" : "size_opt_s")}</Text>
                    </View>
                    <View style={{ alignItems: "flex-start" }}>
                      {!q && (area == null || !hasArea(j)) && <Text style={st.cardS}>{t("from_lbl")}</Text>}
                      <Text style={st.optP}>{money(q ? j.market_price : area == null ? fromPrice(j) : fairMarket(j, 1, { AREA: area }, "today"))}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {!!quoteJob && !!jt && !quoteSvc && areaBlock}
          </>
        )}

        {basket.length > 0 && (
          <View style={st.box}>
            <Text style={st.boxH}>{t("items_t")}</Text>
            {basket.map((l, i) => (
              <View key={i} style={st.itemRow}>
                <Text style={st.itemN}>{numD(i + 1)}</Text>
                <Text style={st.itemText}>{lineSpec(l)}</Text>
                <Pressable onPress={() => setBasket((b) => b.filter((_, k) => k !== i))} hitSlop={8} accessibilityLabel={t("dev_remove")}>
                  <Icon name="close-circle-outline" size={20} color={C.muted} />
                </Pressable>
              </View>
            ))}
            <Text style={st.note}>{jt ? t("items_cur_note") : t("items_pick_note")}</Text>
          </View>
        )}

        {bigCards ? null : <Text style={st.label}>{basket.length ? t("items_next") : t("job_type")}</Text>}
        {bigCards ? (quoteSvc ? <QuoteCard role="customer" fee={Number(jt!.market_price)} /> : null) : areaSvc ? (
          <View style={st.cards}>
            {jobs.map((j) => {
              const on = jt?.id === j.id, uu = unitOf(j), off = areaOff(j);
              return (
                <Pressable key={j.id} onPress={() => { if (!off) pick(j); }} style={[st.cardJ, on && st.cardOn, off && { opacity: 0.45 }]} accessibilityRole="button" accessibilityState={{ selected: on, disabled: off }}>
                  <Icon name={(UNIT_ICON[uu] || "hammer-wrench") as any} size={22} color={on ? C.brandDark : C.muted} />
                  <View style={{ flex: 1 }}>
                    <Text style={[st.cardT, on && { color: C.brandDark }]} numberOfLines={2}>{shortName(j)}</Text>
                    <Text style={st.cardS}>{off ? t("area_na") : t("uh_" + uu)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={st.wrap}>
            {jobs.map((j) => <Chip key={j.id} label={j.name_ar} on={jt?.id === j.id} onPress={() => pick(j)} />)}
          </View>
        )}
        {!!jobDesc && <Text style={st.jobDesc}>{jobDesc}</Text>}

        {jt && !units && jtFactors(jt).filter((f) => !(areaSvc && f.k === "AREA")).length > 0 && (
          <View style={st.box}>
            <Text style={st.boxH}>{t("fq_title")}</Text>
            {jtFactors(jt).filter((f) => !(areaSvc && f.k === "AREA")).map((f) => {
              // options sharing a group (e.g. porcelain in several sizes) show as one choice, then their sizes
              const sel = optIdx(f, answers);
              const groups: { g: string; idx: number[] }[] = [];
              f.o.forEach((o: any, i) => { const g = o.g || o.ar; const x = groups.find((y) => y.g === g); if (x) x.idx.push(i); else groups.push({ g, idx: [i] }); });
              const cur = groups.find((y) => y.idx.includes(sel));
              return (
                <View key={f.k} style={{ marginTop: 12 }}>
                  <Text style={st.boxQ}>{f.q_ar}</Text>
                  <View style={[st.wrap, { marginTop: 8 }]}>
                    {groups.map((gr) => <Chip key={gr.g} label={gr.g} on={cur === gr} onPress={() => { if (cur !== gr) setAnswer(f.k, gr.idx[0]); }} />)}
                  </View>
                  {cur && cur.idx.length > 1 && (
                    <>
                      <Text style={[st.boxQ, { marginTop: 10 }]}>{t("size_q")}</Text>
                      <View style={[st.wrap, { marginTop: 8 }]}>
                        {cur.idx.map((i) => <Chip key={i} label={(f.o[i] as any).s || f.o[i].ar} on={sel === i} onPress={() => setAnswer(f.k, i)} />)}
                      </View>
                    </>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {jt && !units && u !== "job" && (
          <View style={st.box}>
            <View style={st.qtyRow}>
              <Text style={[st.boxQ, { flex: 1 }]}>{qLabel(jt)}</Text>
              <Stepper value={qty} max={jt.qty_max || 1000} onChange={(v) => setQty(isCount(jt) ? Math.round(v) : Math.ceil(v))} />
            </View>
            {!basket.length && <Pressable onPress={() => { setUnsure(!unsure); if (!unsure) setQty(1); }} style={[st.unsure, unsure && st.unsureOn]}>
              <Icon name="help-circle-outline" size={16} color={unsure ? C.brandDark : C.muted} />
              <Text style={[st.unsureText, unsure && { color: C.brandDark }]}>{t(u === "m2" ? "qty_unsure_area" : u === "m" ? "qty_unsure_len" : "qty_unsure")}</Text>
            </Pressable>}
            {measured ? (
              <View style={st.measure}>
                <Icon name="ruler-square" size={18} color={C.brandDark} />
                <Text style={st.measureText}>{t("qty_unsure_rule", { p: money(unitRate), u: uLabel(jt), f: money(inspFee) })}</Text>
              </View>
            ) : <Text style={st.note}>{t("qty_note_plain")}</Text>}
          </View>
        )}

        {areaSvc && !quoteJob && jt && !units && !unsure && (
          <Pressable style={st.addDev} onPress={addItem}>
            <Icon name="plus" size={18} color={C.brandDark} />
            <Text style={st.addDevText}>{t("items_add")}</Text>
          </Pressable>
        )}

        {units && (
          <View style={st.box}>
            <Text style={st.boxH}>{t("fq_title")}</Text>
            {units.map((un, i) => {
              const uj = jobType(un.j);
              return (
                <View key={i} style={st.unit}>
                  <View style={st.unitHead}>
                    <Text style={st.unitTitle}>{t("device_n", { n: numD(i + 1) })}</Text>
                    {units.length > 1 && (
                      <Pressable onPress={() => { const n = units.filter((_, k) => k !== i); setUnits(n); setJt(jobType(n[0].j)); }} hitSlop={8}>
                        <Text style={st.unitX}>✕ {t("dev_remove")}</Text>
                      </Pressable>
                    )}
                  </View>
                  <Text style={st.boxQ}>{t("dev_service")}</Text>
                  <View style={[st.wrap, { marginTop: 8 }]}>
                    {multiJobs.map((m) => <Chip key={m.id} label={m.name_ar} on={m.id === un.j} onPress={() => setUnitJob(i, m.id)} />)}
                  </View>
                  {jtFactors(uj).map((f) => (
                    <View key={f.k} style={{ marginTop: 12 }}>
                      <Text style={st.boxQ}>{f.q_ar}</Text>
                      <View style={[st.wrap, { marginTop: 8 }]}>
                        {f.o.map((o, k) => <Chip key={k} label={o.ar} on={optIdx(f, un.a) === k} onPress={() => setUnit(i, { a: { [f.k]: k } })} />)}
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
            {units.length < 10 && (
              <Pressable style={st.addDev} onPress={() => setUnits((us) => [...us!, { j: us![us!.length - 1].j, a: {} }])}>
                <Icon name="plus" size={18} color={C.brandDark} />
                <Text style={st.addDevText}>{t("dev_add")}</Text>
              </Pressable>
            )}
            <Text style={st.note}>{t("dev_note")}</Text>
          </View>
        )}

        <Text style={st.label}>{t("when")}</Text>
        <Segmented value={when} onChange={setWhen}
          options={WHENS.filter((k) => !(k === "today" && todayOver())).map((k) => ({ value: k, label: t("when_" + k) }))} />
        {when !== "now" && (
          <>
            <Text style={[st.note, { marginTop: 10 }]}>{t("slot_q")}</Text>
            <View style={[st.wrap, { marginTop: 8 }]}>
              {openSlots.map((k) => <Chip key={k} label={t("slot_" + k)} on={slot === k} onPress={() => setSlot(k)} />)}
            </View>
          </>
        )}

        {quoteSvc ? null : hasSel && needArea ? (
          <View style={[st.price, { alignItems: "center" }]}><Text style={st.note}>{t("area_first")}</Text></View>
        ) : hasSel ? (
          <View style={st.price}>
            <View style={st.priceTop}>
              <Text style={st.priceMk}>{t("market_avg")}</Text>
              <Text style={st.strike}>{money(market)}</Text>
            </View>
            <Text style={st.priceLbl}>{t(measured ? "price_from_lbl" : "service_price")}</Text>
            <Text style={st.priceBig}>{money(price)}</Text>
            {market > price && (
              <View style={st.save}><Icon name="check-circle" size={15} color={C.brandDark} /><Text style={st.saveText}>{t("you_save", { n: money(market - price) })}</Text></View>
            )}
            <Text style={st.priceNote}>{t(service === "cleaning" ? "clean_price" : "price_one_note")}</Text>
            {!measured && service !== "cleaning" && <Text style={st.priceNote}>{t("price_scope_note")}</Text>}
            {allLines.length > 1 && <Text style={st.priceNote}>{t("items_one_visit")}</Text>}
            {jt && !units && <IncExc j={jt} />}
          </View>
        ) : (
          <View style={[st.price, { alignItems: "center" }]}><Text style={st.note}>{t("choose_job_first")}</Text></View>
        )}

        {service === "appliances" && (
          <>
            <Text style={st.label}>{t("brand_l")}</Text>
            <Field value={brand} onChangeText={setBrand} placeholder={t("brand_ph")} maxLength={80} />
          </>
        )}

        <Text style={st.label}>{t("describe")}</Text>
        <Field value={desc} onChangeText={setDesc} multiline placeholder={t("ph_" + service) !== "ph_" + service ? t("ph_" + service) : t("describe_ph")}
          style={{ height: 96, paddingTop: 14, textAlignVertical: "top" }} />
        {sugg.length > 0 && (
          <View style={st.sugg}>
            <View style={st.suggHead}><Icon name="lightbulb-on-outline" size={18} color={C.brandDark} /><Text style={st.suggT}>{t("sugg_t")}</Text></View>
            {sugg.map((x) => {
              const p = unitOf(x.j) === "job" || isMulti(x.j) ? fairMarket(x.j, 1, {}, when) : fairMarket(x.j, x.qty, {}, when);
              return (
                <Pressable key={x.j.id} style={st.suggRow} onPress={() => applySugg(x)}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.suggName}>{x.j.name_ar}</Text>
                    {unitOf(x.j) !== "job" && !isMulti(x.j) && <Text style={st.suggSub}>{numD(x.qty)} {uLabel(x.j)}</Text>}
                  </View>
                  <Text style={st.suggPrice}>{money(p)}</Text>
                  <Icon name="chevron-left" size={18} color={C.brandDark} />
                </Pressable>
              );
            })}
            <Text style={st.suggNote}>{t("sugg_note")}</Text>
          </View>
        )}
        <Text style={st.label}>{t(needMedia ? "media_t_req" : (service === "cleaning" ? "media_t_cl" : "media_t"))}</Text>
        <Text style={st.note}>{t(service === "cleaning" ? "media_sub_cl" : "media_sub")}</Text>
        {video ? (
          <View style={st.videoRow}>
            <Icon name="video" size={22} color={C.brandDark} />
            <Text style={st.videoText}>{t("video_added")}{video.sec ? ` • ${numD(video.sec)} ${t("sec_short")}` : ""}</Text>
            <Pressable onPress={() => setVideo(null)} hitSlop={8} accessibilityLabel={t("dev_remove")}><Icon name="close-circle-outline" size={22} color={C.muted} /></Pressable>
          </View>
        ) : (
          <View style={[st.wrap, { marginTop: 10 }]}>
            <Pressable onPress={() => takeVideo(true)} style={st.mediaBtn}><Icon name="video-outline" size={20} color={C.brandDark} /><Text style={st.mediaBtnT}>{t("video_record")}</Text></Pressable>
            <Pressable onPress={() => takeVideo(false)} style={st.mediaBtn}><Icon name="folder-play-outline" size={20} color={C.brandDark} /><Text style={st.mediaBtnT}>{t("video_pick")}</Text></Pressable>
          </View>
        )}
        <View style={[st.wrap, { marginTop: 10 }]}>
          {photos.map((p, i) => (
            <Pressable key={p} onPress={() => setPhotos((x) => x.filter((_, k) => k !== i))}>
              <Image source={{ uri: p }} style={st.photo} />
              <View style={st.photoX}><Icon name="close" size={14} color="#fff" /></View>
            </Pressable>
          ))}
          {photos.length < 3 && (
            <Pressable onPress={addPhoto} style={[st.photoAdd, photos.length === 0 && { flex: 1, flexDirection: row, gap: 8 }]}>
              <Icon name="camera" size={22} color={C.muted} />
              {photos.length === 0 && <Text style={st.note}>{t(service === "cleaning" ? "add_photo_cl" : "add_photo")}</Text>}
            </Pressable>
          )}
        </View>

        <Text style={st.label}>{t("address")}</Text>
        <View style={st.street}>
          <Icon name="map-marker" size={18} color={C.brand} />
          <Field value={street} onChangeText={(v) => { setStreet(v); setStreetEdited(true); }} placeholder={t("street_ph")} style={st.streetInput} />
          {geoBusy && <ActivityIndicator size="small" color={C.muted} />}
        </View>
        <Field value={details} onChangeText={setDetails} placeholder={t("details_ph")} style={{ marginTop: 8 }} />
        <View style={st.switchRow}>
          <Text style={[st.note, { flex: 1, marginTop: 0 }]}>{t("save_address")}</Text>
          <Switch value={saveAddr} onValueChange={setSaveAddr} trackColor={{ true: C.brand, false: C.line }} thumbColor="#fff" />
        </View>
        {saveAddr && <Field value={addrLabel} onChangeText={setAddrLabel} placeholder={t("addr_label_ph")} />}

        <Text style={[st.note, { marginTop: 16 }]}>{t(quoteSvc ? "q_card_n" : service === "cleaning" ? "clean_note" : "parts_note")}</Text>
        <ErrorNote text={err} />
      </ScrollView>

      <View style={[st.cta, { paddingBottom: insets.bottom + 12 }]}>
        {(quoteSvc || (hasSel && !needArea)) && (
          <View style={st.ctaPrice}>
            <Text style={st.ctaPriceLbl}>{t(quoteSvc ? "q_fee" : measured ? "price_from_lbl" : "service_price")}</Text>
            <Text style={st.ctaPriceVal}>{money(quoteSvc ? Number(jt!.market_price) : price)}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Button kind="brand" title={busy ? t("sending") : t(quoteSvc ? "q_cta" : "find_tech")} onPress={send} loading={busy} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const UNIT_ICON: Record<string, string> = { m2: "texture-box", m: "ruler", day: "account-hard-hat", unit: "counter", job: "magnify", point: "counter", trip: "truck-outline" };

const st = StyleSheet.create({
  rebook: { flexDirection: row, alignItems: "center", gap: 12, backgroundColor: C.brandSoft, borderRadius: R.lg, padding: 12, marginTop: 12 },
  rebookName: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text },
  rebookSub: { ...rtl, fontSize: 12.5, color: C.brandDark, marginTop: 2, lineHeight: 18 },
  cards: { flexDirection: row, flexWrap: "wrap", gap: 8, marginTop: 8 },
  videoRow: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 10 },
  videoText: { ...rtl, flex: 1, fontSize: 14, fontWeight: "700", color: C.brandDark },
  mediaBtn: { flex: 1, flexDirection: row, alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: C.brand, borderStyle: "dashed", borderRadius: R.md, paddingVertical: 12 },
  mediaBtnT: { fontSize: 13.5, fontWeight: "700", color: C.brandDark },
  cardJ: { width: "48.5%", flexDirection: row, alignItems: "center", gap: 8, borderWidth: 1, borderColor: C.line, backgroundColor: "#fff", borderRadius: R.md, padding: 10, minHeight: 58 },
  opt: { flexDirection: row, alignItems: "center", gap: 12, borderWidth: 1, borderColor: C.line, backgroundColor: "#fff", borderRadius: R.lg, padding: 14 },
  optIc: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  optT: { ...rtl, fontSize: 16, fontWeight: "800", color: C.ink },
  optP: { fontSize: 17, fontWeight: "800", color: C.ink },
  cardOn: { borderColor: C.brand, borderWidth: 2, backgroundColor: C.brandSoft },
  cardT: { ...rtl, fontSize: 14, fontWeight: "700", color: C.ink },
  cardS: { ...rtl, fontSize: 12, color: C.muted, marginTop: 2 },
  itemRow: { flexDirection: row, alignItems: "center", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  itemN: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.brandSoft, color: C.brandDark, textAlign: "center", fontWeight: "700", fontSize: 12, lineHeight: 22, overflow: "hidden" },
  itemText: { ...rtl, flex: 1, fontSize: 13.5, color: C.ink },
  nearPill: { position: "absolute", flexDirection: row, alignItems: "center", gap: 6, backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  nearPillText: { ...rtl, flex: 1, fontSize: 12.5, fontWeight: "700", color: C.ink },
  sugg: { backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 10, gap: 8 },
  suggHead: { flexDirection: row, alignItems: "center", gap: 6 },
  suggT: { ...rtl, fontSize: 13.5, fontWeight: "800", color: C.brandDark },
  suggRow: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: R.sm, paddingVertical: 10, paddingHorizontal: 12 },
  suggName: { ...rtl, fontSize: 14, fontWeight: "700", color: C.text },
  suggSub: { ...rtl, fontSize: 12, color: C.muted, marginTop: 2 },
  suggPrice: { fontSize: 14, fontWeight: "900", color: C.ink },
  suggNote: { ...rtl, fontSize: 11.5, color: C.muted },
  measure: { flexDirection: row, alignItems: "flex-start", gap: 8, backgroundColor: C.brandSoft, borderRadius: R.md, padding: 12, marginTop: 12 },
  measureText: { ...rtl, flex: 1, fontSize: 13, lineHeight: 20, color: C.text },
  backPill: { position: "absolute", zIndex: 20, elevation: 8, flexDirection: row, alignItems: "center", gap: 6, height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  backText: { fontSize: 15, fontWeight: "800", color: C.ink },
  round: { position: "absolute", zIndex: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 8 },
  sheet: { flex: 1, marginTop: -22, backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  title: { ...rtl, flex: 1, fontSize: 21, fontWeight: "800", color: C.text },
  guar: { flexDirection: row, alignItems: "center", gap: 4, backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  guarText: { fontSize: 12, fontWeight: "700", color: C.brandDark },
  hint: { ...rtl, fontSize: 13, color: C.muted, marginTop: 10 },
  label: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text, marginTop: 20, marginBottom: 10 },
  wrap: { flexDirection: row, flexWrap: "wrap", gap: 8 },
  jobDesc: { ...rtl, fontSize: 13, color: C.muted, marginTop: 10, lineHeight: 20, backgroundColor: "#fff", borderRadius: R.sm, padding: 12 },
  box: { backgroundColor: "#fff", borderRadius: R.lg, padding: 16, marginTop: 14, borderWidth: 1, borderColor: "#EDF1F5" },
  boxH: { ...rtl, fontSize: 14, fontWeight: "800", color: C.brandDark },
  boxQ: { ...rtl, fontSize: 14, fontWeight: "700", color: C.text },
  qtyRow: { flexDirection: row, alignItems: "center", gap: 12 },
  unsure: { flexDirection: row, alignItems: "center", gap: 6, alignSelf: "flex-end", marginTop: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: C.line },
  unsureOn: { borderColor: C.brand, backgroundColor: C.brandSoft },
  unsureText: { fontSize: 13, fontWeight: "600", color: C.muted },
  note: { ...rtl, fontSize: 13, color: C.muted, marginTop: 8, lineHeight: 20 },
  unit: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 14, paddingTop: 14 },
  unitHead: { flexDirection: row, justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  unitTitle: { fontSize: 15, fontWeight: "800", color: C.ink },
  unitX: { fontSize: 13, color: C.danger, fontWeight: "700" },
  addDev: { flexDirection: row, alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14, height: 48, borderRadius: R.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.brand },
  addDevText: { color: C.brandDark, fontWeight: "800", fontSize: 15 },
  price: { backgroundColor: "#fff", borderRadius: R.lg, padding: 18, marginTop: 20, borderWidth: 1.5, borderColor: C.brandSoft },
  priceTop: { flexDirection: row, justifyContent: "space-between", alignItems: "center" },
  priceMk: { fontSize: 14, color: C.muted, writingDirection: "rtl" },
  strike: { fontSize: 15, color: C.muted, textDecorationLine: "line-through" },
  priceLbl: { textAlign: "center", fontSize: 13, color: C.muted, marginTop: 10 },
  priceBig: { textAlign: "center", fontSize: 34, fontWeight: "900", color: C.ink, marginTop: 2 },
  save: { flexDirection: row, alignItems: "center", gap: 5, alignSelf: "center", backgroundColor: C.brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8 },
  saveText: { fontSize: 13, fontWeight: "700", color: C.brandDark },
  priceNote: { textAlign: "center", fontSize: 12.5, color: C.muted, marginTop: 10, lineHeight: 19, writingDirection: "rtl" },
  photo: { width: 76, height: 76, borderRadius: R.sm },
  photoX: { position: "absolute", top: 4, left: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,.55)", alignItems: "center", justifyContent: "center" },
  photoAdd: { height: 76, minWidth: 76, borderRadius: R.sm, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  street: { flexDirection: row, alignItems: "center", gap: 8, backgroundColor: "#fff", borderWidth: 1.5, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 12 },
  streetInput: { flex: 1, minWidth: 0, borderWidth: 0, paddingHorizontal: 0 },
  switchRow: { flexDirection: row, alignItems: "center", gap: 10, marginTop: 12, marginBottom: 6 },
  cta: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: row, alignItems: "center", gap: 14, paddingHorizontal: 18, paddingTop: 4, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: C.line },
  ctaPrice: { alignItems: "flex-end" },
  ctaPriceLbl: { fontSize: 12, color: C.muted },
  ctaPriceVal: { fontSize: 20, fontWeight: "900", color: C.ink },
});
