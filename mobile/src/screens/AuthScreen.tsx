import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sb, normPhone, phoneToEmail } from "../supabase";
import { T, friendlyError } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, Card, ErrorNote, Field, Label, Segmented, Wordmark } from "../ui/kit";
import { SUPPORT_WA, TERMS_URL } from "../config";

type Role = "customer" | "technician";
type Step = "phone" | "login" | "register";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<Role>("customer");
  const [step, setStep] = useState<Step>("phone");
  const [phoneRaw, setPhoneRaw] = useState("");
  const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<Role | null>(null);
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const [wrongType, setWrongType] = useState<Role | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setErr(null);
    setBusy(true);
    try { await fn(); } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };

  const goPhone = () => run(async () => {
    const p = normPhone(phoneRaw);
    if (!/^01\d{9}$/.test(p)) throw new Error(T.e_phone);
    const { data, error } = await sb.rpc("phone_account_type", { p_phone: p });
    if (error) throw error;
    setPhone(p);
    const k = data === "technician" || data === "customer" ? (data as Role) : null;
    setKind(k);
    setPw("");
    // a number registered as one type cannot be used as the other: stop and say so
    if (k && k !== role) { setWrongType(k); return; }
    setStep(k ? "login" : "register");
  });

  const goLogin = () => run(async () => {
    const { error } = await sb.auth.signInWithPassword({ email: phoneToEmail(phone), password: pw });
    if (error) throw error;
  });

  const goRegister = () => run(async () => {
    const full_name = name.trim();
    if (!full_name) throw new Error(T.e_name);
    if (pw.length < 6) throw new Error(T.e_pw);
    const meta: Record<string, string> = { role, full_name, phone };
    if (role === "customer" && ref.trim()) meta.ref = ref.trim().toUpperCase();
    const { data, error } = await sb.auth.signUp({ email: phoneToEmail(phone), password: pw, options: { data: meta } });
    if (error) throw error;
    if (!data.session) throw new Error(T.e_activate);
  });

  const back = () => { setErr(null); setForgot(false); setStep("phone"); };
  const isC = role === "customer";
  const heroTitle = step === "login" ? T.welcome_back : step === "register" ? T.first_time : isC ? T.hero_c : T.hero_t;
  const heroSub = step === "login" ? phone : step === "register" ? T.one_step : isC ? T.hero_c_sub : T.hero_t_sub;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[st.hero, { paddingTop: insets.top + 18 }]}>
          <View style={st.brandRow}>
            <Image source={require("../../assets/mark.png")} style={st.mark} />
            <Wordmark light size={26} />
          </View>
          <Text style={st.heroTitle}>{heroTitle}</Text>
          <Text style={[st.heroSub, step === "login" && { writingDirection: "ltr" }]}>{heroSub}</Text>
        </View>

        <View style={st.body}>
          <Card>
            {step === "phone" && (
              <>
                <Segmented<Role>
                  value={role}
                  onChange={(v) => { setRole(v); setErr(null); }}
                  options={[{ value: "customer", label: T.role_c }, { value: "technician", label: T.role_t }]}
                />
                <Text style={st.h3}>{T.your_phone}</Text>
                <Text style={st.muted}>{T.once_only}</Text>
                <View style={st.phone}>
                  <Field
                    value={phoneRaw}
                    onChangeText={setPhoneRaw}
                    keyboardType="phone-pad"
                    placeholder="10 1234 5678"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    onSubmitEditing={goPhone}
                    style={st.phoneInput}
                  />
                  <View style={st.cc}><Text style={st.ccText}>+20</Text></View>
                </View>
                <ErrorNote text={err} />
                <Button title={T.continue} onPress={goPhone} loading={busy} />
              </>
            )}

            {step === "login" && (
              <>
                <Pressable onPress={back} hitSlop={8}><Text style={st.back}>→ {T.change_phone}</Text></Pressable>
                {kind && (
                  <View style={st.accKind}>
                    <Text style={st.accKindText}>{kind === "technician" ? T.acc_is_t : T.acc_is_c}</Text>
                  </View>
                )}
                <Label>{T.password}</Label>
                <Field value={pw} onChangeText={setPw} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={goLogin} autoFocus />
                <ErrorNote text={err} />
                <Button title={T.login} onPress={goLogin} loading={busy} />
                <Button kind="link" title={T.forgot} onPress={() => setForgot(!forgot)} />
                {forgot && (
                  <View style={st.forgot}>
                    <Text style={st.forgotT}>{T.forgot_t}</Text>
                    <Text style={st.muted}>{T.forgot_sub}</Text>
                    <Button kind="outline" title={T.contact_support_wa} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(T.forgot_msg.replace("{p}", phone))}`)} />
                  </View>
                )}
              </>
            )}

            {step === "register" && (
              <>
                <Pressable onPress={back} hitSlop={8}><Text style={st.back}>→ {T.change_phone}</Text></Pressable>
                <Text style={[st.muted, { writingDirection: "ltr", textAlign: "right" }]}>{phone}</Text>
                <Label>{T.acc_type}</Label>
                <Segmented<Role>
                  value={role}
                  onChange={setRole}
                  options={[{ value: "customer", label: T.role_c }, { value: "technician", label: T.role_t }]}
                />
                <Label>{T.your_name}</Label>
                <Field value={name} onChangeText={setName} autoComplete="name" textContentType="name" autoFocus />
                <Label>{T.make_pw}</Label>
                <Field value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
                {isC && (
                  <>
                    <Label>{T.ref_code_ph}</Label>
                    <Field value={ref} onChangeText={(v) => setRef(v.toUpperCase())} autoCapitalize="characters" maxLength={10} style={{ writingDirection: "ltr" }} />
                  </>
                )}
                <ErrorNote text={err} />
                <Button title={T.lets_go} onPress={goRegister} loading={busy} />
                <Text style={st.terms}>
                  {T.terms_agree} <Text style={st.link} onPress={() => Linking.openURL(TERMS_URL)}>{T.terms_link}</Text>
                </Text>
              </>
            )}
          </Card>

          {step === "phone" && (
            <View style={st.trust}>
              <Text style={st.trustText}>✓ {T.verified_full}</Text>
              <View style={st.dot} />
              <Text style={st.trustText}>✓ {T.guarantee}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal visible={!!wrongType} transparent animationType="fade" onRequestClose={() => setWrongType(null)}>
        <View style={st.backdrop}>
          <View style={st.sheet}>
            <View style={st.alertIcon}><Text style={{ fontSize: 26, color: C.warn }}>!</Text></View>
            <Text style={st.sheetTitle}>{wrongType === "technician" ? T.wrong_type_t : T.wrong_type_c}</Text>
            <Text style={st.sheetBody}>{wrongType === "technician" ? T.wrong_type_t_sub : T.wrong_type_c_sub}</Text>
            <Button
              title={wrongType === "technician" ? T.login_as_t : T.login_as_c}
              onPress={() => { if (wrongType) setRole(wrongType); setWrongType(null); setStep("login"); }}
            />
            <Button kind="link" title={T.use_other_number} onPress={() => { setWrongType(null); setPhoneRaw(""); }} />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  forgot: { backgroundColor: C.bg, borderRadius: R.md, padding: 14, marginTop: 6 },
  forgotT: { ...rtl, fontSize: 15, fontWeight: "800", color: C.text, marginBottom: 4 },
  hero: { backgroundColor: C.ink, paddingHorizontal: 24, paddingBottom: 64, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  brandRow: { flexDirection: row, alignItems: "center", gap: 10, marginBottom: 28 },
  mark: { width: 34, height: 34, borderRadius: 9 },
  heroTitle: { ...rtl, color: "#fff", fontSize: 30, lineHeight: 42, fontWeight: "800" },
  heroSub: { ...rtl, color: "#B6C2D3", fontSize: 16, lineHeight: 25, marginTop: 10 },
  body: { paddingHorizontal: 18, marginTop: -40, paddingBottom: 32 },
  h3: { ...rtl, fontSize: 18, fontWeight: "700", color: C.text, marginTop: 20 },
  muted: { ...rtl, fontSize: 14, color: C.muted, marginTop: 6, marginBottom: 14, lineHeight: 21 },
  phone: { flexDirection: "row", alignItems: "center", gap: 8 },
  cc: { height: 54, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  ccText: { fontSize: 17, fontWeight: "700", color: C.text, writingDirection: "ltr" },
  phoneInput: { flex: 1, minWidth: 0, width: "100%", writingDirection: "ltr", textAlign: "left", letterSpacing: 1 },
  back: { ...rtl, color: C.brandDark, fontWeight: "700", fontSize: 15, marginBottom: 6 },
  accKind: { backgroundColor: C.brandSoft, borderRadius: R.sm, padding: 12, marginTop: 8 },
  accKindText: { ...rtl, color: C.brandDark, fontWeight: "700", fontSize: 14 },
  terms: { ...rtl, textAlign: "center", color: C.muted, fontSize: 13, marginTop: 14, lineHeight: 20 },
  link: { color: C.brandDark, fontWeight: "700" },
  trust: { flexDirection: row, alignItems: "center", justifyContent: "center", gap: 10, marginTop: 18 },
  trustText: { color: C.muted, fontSize: 14, fontWeight: "600" },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "#CBD5E1" },
  backdrop: { flex: 1, backgroundColor: "rgba(11,21,38,.55)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  alertIcon: { alignSelf: "center", width: 56, height: 56, borderRadius: 28, backgroundColor: C.warnSoft, alignItems: "center", justifyContent: "center" },
  sheetTitle: { textAlign: "center", fontSize: 19, fontWeight: "800", color: C.text, marginTop: 14, writingDirection: "rtl" },
  sheetBody: { textAlign: "center", fontSize: 15, color: C.muted, marginTop: 8, lineHeight: 23, writingDirection: "rtl" },
});
