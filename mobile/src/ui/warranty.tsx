import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sb } from "../supabase";
import { friendlyError, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { Button, Field } from "./kit";
import { Icon } from "./svc";
import { notice } from "./confirm";

export type Claim = { id: string; status: string; body: string; visit_text?: string | null; created_at: string };

// the latest guarantee claim on a job (customer and the job's technician can read it)
export function useClaim(requestId: string, bump = 0) {
  const [claim, setClaim] = useState<Claim | null | undefined>(undefined);
  const load = useCallback(async () => {
    const { data } = await sb.from("reports").select("id,status,body,visit_text,created_at").eq("request_id", requestId).eq("kind", "warranty")
      .order("created_at", { ascending: false }).limit(1);
    setClaim((data && data[0]) || null);
  }, [requestId]);
  useEffect(() => { load(); }, [load, bump]);
  return { claim, reload: load };
}

const STEP: Record<string, { k: string; color: string; bg: string; icon: string }> = {
  open: { k: "w_open", color: C.warn, bg: C.warnSoft, icon: "clock-outline" },
  scheduled: { k: "w_scheduled", color: C.brandDark, bg: C.brandSoft, icon: "calendar-check" },
  fixed: { k: "w_fixed", color: C.brandDark, bg: C.brandSoft, icon: "wrench-check" },
  escalated: { k: "w_escalated", color: "#6D4FD1", bg: "#F0ECFD", icon: "account-tie-voice" },
  closed: { k: "w_closed", color: C.muted, bg: C.bg, icon: "check-circle" },
};

// status of the claim, plus what each side can do next
export function ClaimStatus({ claim, role, onChanged }: { claim: Claim; role: "customer" | "tech"; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [when, setWhen] = useState("");
  const s = STEP[claim.status] || STEP.open;
  const run = async (key: string, fn: () => PromiseLike<{ error: any }>) => {
    setBusy(key);
    try { const { error } = await fn(); if (error) throw error; onChanged(); } catch (e) { notice(friendlyError(e)); } finally { setBusy(null); }
  };
  const techCan = role === "tech" && ["open", "scheduled", "escalated"].includes(claim.status);
  return (
    <View style={st.box}>
      <View style={[st.pill, { backgroundColor: s.bg }]}>
        <Icon name={s.icon as any} size={16} color={s.color} />
        <Text style={[st.pillT, { color: s.color }]}>{t(s.k)}</Text>
      </View>
      <Text style={st.quote}>«{claim.body}»</Text>
      {!!claim.visit_text && claim.status !== "closed" && <Text style={st.line}>{t("w_visit", { d: claim.visit_text })}</Text>}
      {role === "customer" && claim.status === "open" && <Text style={st.muted}>{t("w_open_sub")}</Text>}
      {role === "customer" && claim.status === "escalated" && <Text style={st.muted}>{t("w_escalated_sub")}</Text>}

      {techCan && (
        <>
          <Text style={st.muted}>{t("w_tech_sub")}</Text>
          <Field value={when} onChangeText={setWhen} placeholder={t("w_when_ph")} maxLength={120} style={{ marginTop: 8 }} />
          <Button kind="outline" title={t("w_set_visit")} disabled={!when.trim()} loading={busy === "s"}
            onPress={() => run("s", () => sb.rpc("warranty_schedule", { p_report: claim.id, p_when: when.trim() }))} />
          <Button kind="brand" title={t("w_mark_fixed")} loading={busy === "f"}
            onPress={() => run("f", () => sb.rpc("warranty_fixed", { p_report: claim.id }))} />
        </>
      )}
      {role === "customer" && claim.status === "fixed" && (
        <>
          <Text style={st.muted}>{t("w_confirm_q")}</Text>
          <Button kind="brand" title={t("w_ok")} loading={busy === "y"} onPress={() => run("y", () => sb.rpc("warranty_confirm", { p_report: claim.id, p_ok: true }))} />
          <Button kind="link" title={t("w_not_ok")} loading={busy === "n"} onPress={() => run("n", () => sb.rpc("warranty_confirm", { p_report: claim.id, p_ok: false }))} />
        </>
      )}
    </View>
  );
}

// technician side: a card on the finished job whenever the customer has a guarantee claim
export function TechClaimCard({ requestId }: { requestId: string }) {
  const { claim, reload } = useClaim(requestId);
  if (!claim) return null;
  return (
    <View style={st.card}>
      <View style={st.head}>
        <View style={st.icBox}><Icon name="shield-alert-outline" size={22} color={C.warn} /></View>
        <View style={{ flex: 1 }}><Text style={st.h}>{t("w_tech_title")}</Text><Text style={st.muted}>{t("w_tech_rule")}</Text></View>
      </View>
      <ClaimStatus claim={claim} role="tech" onChanged={reload} />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, marginTop: 12, borderWidth: 1.5, borderColor: C.warnSoft },
  head: { flexDirection: row, alignItems: "center", gap: 10 },
  icBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.warnSoft, alignItems: "center", justifyContent: "center" },
  h: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  box: { marginTop: 12, gap: 6 },
  pill: { flexDirection: row, alignSelf: "flex-end", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  pillT: { fontSize: 13, fontWeight: "800" },
  quote: { ...rtl, fontSize: 14, color: C.text, lineHeight: 21 },
  line: { ...rtl, fontSize: 14, fontWeight: "700", color: C.brandDark },
  muted: { ...rtl, fontSize: 13, color: C.muted, lineHeight: 19 },
});
