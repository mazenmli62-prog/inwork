import { Alert, Platform } from "react-native";

// native confirm dialog; resolves true when the person confirms
export function confirmBox(title: string, body: string, ok: string, cancel = "رجوع", destructive = false): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(typeof window !== "undefined" ? window.confirm(`${title}\n${body}`) : true);
  return new Promise((res) => {
    Alert.alert(title, body, [
      { text: cancel, style: "cancel", onPress: () => res(false) },
      { text: ok, style: destructive ? "destructive" : "default", onPress: () => res(true) },
    ], { cancelable: true, onDismiss: () => res(false) });
  });
}

export function notice(title: string, body = "") {
  if (Platform.OS === "web") { if (typeof window !== "undefined") window.alert(`${title}\n${body}`); return; }
  Alert.alert(title, body);
}
