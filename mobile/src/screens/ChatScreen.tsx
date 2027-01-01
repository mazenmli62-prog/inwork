import { useEffect, useRef, useState } from "react";
import { FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { sb } from "../supabase";
import { jobName, profilesMap, store } from "../data";
import { friendlyError, numD, t } from "../i18n";
import { C, R, rtl, row } from "../theme";
import { CHAT_OPEN, getContact, hasPhone } from "../job";
import { Icon } from "../ui/svc";
import { Avatar } from "../ui/live";
import { confirmBox, notice } from "../ui/confirm";
import { ReportUser } from "../ui/safety";
import { Loading, pickPhotos, uploadPhoto } from "../ui/jobbits";

const hhmm = (iso: string) => { const d = new Date(iso); return numD(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`); };

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const me = store.profile!.id;
  const [r, setR] = useState<any>(null);
  const [other, setOther] = useState<any>({});
  const [phone, setPhone] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  // mine: I blocked them (I can undo it); any: either side did
  const [blk, setBlk] = useState({ mine: false, any: false });
  const list = useRef<FlatList>(null);

  const loadBlock = async (otherId: string) => {
    const [{ data: any }, { data: l }] = await Promise.all([sb.rpc("blocked_with", { p_other: otherId }), sb.rpc("my_blocks")]);
    setBlk({ any: !!any, mine: (l || []).some((x: any) => x.id === otherId) });
  };
  const toggleBlock = async () => {
    setMenu(false);
    if (!blk.mine && !(await confirmBox(t("blk_q", { n: other.full_name || "" }), t("blk_sub"), t("blk_ok"), "رجوع", true))) return;
    const { error } = blk.mine ? await sb.rpc("unblock_user", { p_user: other.id }) : await sb.rpc("block_user", { p_request: id });
    if (error) { notice(friendlyError(error)); return; }
    notice(t(blk.mine ? "unblk_done" : "blk_done"));
    await loadBlock(other.id); setPhone(await getContact(id, r.status));
  };

  useEffect(() => {
    (async () => {
      const { data: req } = await sb.from("requests").select("*").eq("id", id).single();
      if (!req) return;
      setR(req);
      const otherId = req.customer_id === me ? req.technician_id : req.customer_id;
      const [pm, ph, { data }] = await Promise.all([profilesMap([otherId]), getContact(id, req.status), sb.from("messages").select("*").eq("request_id", id).order("created_at").limit(300)]);
      setOther(pm[otherId] || { id: otherId }); setPhone(ph); setMsgs(data || []);
      if (otherId) loadBlock(otherId);
    })();
    const ch = sb.channel("chat-" + id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${id}` }, (x: any) => setMsgs((m) => (m.find((y) => y.id === x.new.id) ? m : [...m, x.new])))
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [id]);
  useEffect(() => { AsyncStorage.setItem("chatSeen-" + id, new Date().toISOString()); setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80); }, [msgs.length]);

  const add = (m: any) => setMsgs((x) => (x.find((y) => y.id === m.id) ? x : [...x, m]));
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    if (hasPhone(body) && !(await confirmBox(t("no_numbers_t"), t("no_numbers_sub"), t("send_anyway")))) return;
    setSending(true);
    try {
      const { data: m, error } = await sb.from("messages").insert({ request_id: id, sender_id: me, body }).select().single();
      if (error) throw error;
      setText(""); add(m);
    } catch (e) { notice(friendlyError(e)); } finally { setSending(false); }
  };
  const sendPhoto = async () => {
    const [uri] = await pickPhotos(1);
    if (!uri) return;
    setSending(true);
    try {
      const url = await uploadPhoto(uri, "chat");
      const { data: m, error } = await sb.from("messages").insert({ request_id: id, sender_id: me, body: t("photo_msg"), photo: url }).select().single();
      if (error) throw error;
      add(m);
    } catch (e) { notice(friendlyError(e)); } finally { setSending(false); }
  };

  if (!r) return <Loading />;
  const open = CHAT_OPEN.includes(r.status);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[st.head, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={st.back}><Icon name="arrow-right" size={22} color={C.ink} /></Pressable>
        <Avatar p={other} size={40} />
        <View style={{ flex: 1 }}><Text style={st.name} numberOfLines={1}>{other.full_name || ""}</Text><Text style={st.sub} numberOfLines={1}>{jobName(r)}</Text></View>
        {phone && <Pressable onPress={() => Linking.openURL(`tel:${phone}`)} style={st.call} hitSlop={6}><Icon name="phone" size={20} color="#fff" /></Pressable>}
        {!!other.id && <Pressable onPress={() => setMenu(!menu)} style={st.back} hitSlop={6} accessibilityLabel={t("chat_menu")}><Icon name="dots-vertical" size={22} color={C.ink} /></Pressable>}
      </View>
      {menu && (
        <View style={st.menu}>
          <Pressable style={st.mi} onPress={() => { setMenu(false); setReport(true); }}><Icon name="flag-outline" size={20} color={C.ink} /><Text style={st.miT}>{t("rep_user")}</Text></Pressable>
          <Pressable style={st.mi} onPress={toggleBlock}><Icon name={blk.mine ? "account-check-outline" : "account-cancel-outline"} size={20} color={blk.mine ? C.ink : C.danger} /><Text style={[st.miT, !blk.mine && { color: C.danger }]}>{t(blk.mine ? "unblk" : "blk")}</Text></Pressable>
        </View>
      )}
      <ReportUser visible={report} requestId={id} onClose={() => setReport(false)} />
      <View style={st.guard}><Icon name="shield-check-outline" size={14} color={C.brandDark} /><Text style={st.guardT}>{t("chat_guard")}</Text></View>
      <FlatList
        ref={list}
        data={msgs}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 14, gap: 8, flexGrow: 1 }}
        ListEmptyComponent={<View style={st.empty}><Icon name="message-text-outline" size={40} color="#CBD5E1" /><Text style={st.sub}>{t("no_msgs")}</Text></View>}
        renderItem={({ item: m }) => {
          const mine = m.sender_id === me;
          return (
            <View style={[st.msg, mine ? st.mine : st.theirs]}>
              <View style={[st.bubble, mine ? st.bMine : st.bTheirs]}>
                {!!m.photo && <Pressable onPress={() => Linking.openURL(m.photo)}><Image source={{ uri: m.photo }} style={st.img} /></Pressable>}
                {!(m.photo && m.body === t("photo_msg")) && <Text style={[st.body, mine && { color: "#fff" }]}>{m.body}</Text>}
              </View>
              <Text style={st.tm}>{hhmm(m.created_at)}</Text>
            </View>
          );
        }}
      />
      {open && !blk.any ? (
        <View style={[st.input, { paddingBottom: insets.bottom + 10 }]}>
          <Pressable onPress={sendPhoto} style={st.cam} hitSlop={6} accessibilityLabel={t("send_photo")}><Icon name="camera" size={22} color={C.muted} /></Pressable>
          <TextInput value={text} onChangeText={setText} placeholder={t("type_msg")} placeholderTextColor="#94A3B8" style={st.field} multiline maxLength={1000} />
          <Pressable onPress={send} style={[st.send, (!text.trim() || sending) && { opacity: 0.5 }]} disabled={!text.trim() || sending}>
            <Icon name="send" size={20} color="#fff" style={{ transform: [{ scaleX: -1 }] }} />
          </Pressable>
        </View>
      ) : (
        <Text style={[st.closed, { paddingBottom: insets.bottom + 14 }]}>{t(blk.any ? "blk_closed" : "chat_closed")}</Text>
      )}
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: row, alignItems: "center", gap: 10, backgroundColor: "#fff", paddingHorizontal: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  name: { ...rtl, fontSize: 16, fontWeight: "800", color: C.text },
  sub: { ...rtl, fontSize: 12.5, color: C.muted, marginTop: 2 },
  call: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  menu: { backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 14, paddingBottom: 6 },
  mi: { flexDirection: row, alignItems: "center", gap: 10, paddingVertical: 13 },
  miT: { ...rtl, fontSize: 15, fontWeight: "700", color: C.text },
  guard: { flexDirection: row, alignItems: "center", gap: 6, backgroundColor: C.brandSoft, paddingHorizontal: 14, paddingVertical: 8 },
  guardT: { ...rtl, flex: 1, fontSize: 12, color: C.brandDark },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  msg: { maxWidth: "80%" },
  mine: { alignSelf: "flex-end", alignItems: "flex-end" },
  theirs: { alignSelf: "flex-start", alignItems: "flex-start" },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bMine: { backgroundColor: C.brand, borderBottomRightRadius: 6 },
  bTheirs: { backgroundColor: "#fff", borderBottomLeftRadius: 6, borderWidth: 1, borderColor: "#EDF1F5" },
  body: { ...rtl, fontSize: 15, color: C.text, lineHeight: 22 },
  img: { width: 200, height: 200, borderRadius: 12, marginBottom: 4 },
  tm: { fontSize: 11, color: C.muted, marginTop: 3, marginHorizontal: 4 },
  input: { flexDirection: row, alignItems: "flex-end", gap: 8, backgroundColor: "#fff", paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line },
  cam: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  field: { ...rtl, flex: 1, minWidth: 0, maxHeight: 110, minHeight: 44, backgroundColor: C.bg, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontSize: 15, color: C.text },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  closed: { textAlign: "center", color: C.muted, fontSize: 13, paddingTop: 14, backgroundColor: "#fff" },
});
