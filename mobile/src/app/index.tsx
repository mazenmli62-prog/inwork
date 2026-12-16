import { useState } from "react";
import { View } from "react-native";
import { store } from "../data";
import { t } from "../i18n";
import { TabBar } from "../ui/tabs";
import CustomerHome from "../screens/CustomerHome";
import MyRequests from "../screens/MyRequests";
import HomeFile from "../screens/HomeFile";
import Account from "../screens/Account";
import TechHome from "../screens/TechHome";
import TechEarnings from "../screens/TechEarnings";
import { AdminReports, AdminRequests, AdminStats, AdminTechs } from "../screens/Admin";

// Bottom tabs per role; job, chat and other screens open on top as stack routes.
export default function Index() {
  const role = store.profile?.role;
  const [tab, setTab] = useState("home");
  const p = store.profile!;
  const techReady = role === "technician" && p.services?.length && p.id_front_path && p.status === "approved";

  let tabs: { key: string; icon: any; label: string }[] = [];
  let body: React.ReactNode = null;
  if (role === "admin") {
    tabs = [
      { key: "home", icon: "account-hard-hat", label: t("techs") },
      { key: "reqs", icon: "clipboard-text-outline", label: t("all_requests") },
      { key: "reports", icon: "flag-outline", label: t("reports") },
      { key: "stats", icon: "chart-box-outline", label: t("stats") },
      { key: "me", icon: "account-circle-outline", label: t("nav_profile") },
    ];
    body = tab === "reqs" ? <AdminRequests /> : tab === "reports" ? <AdminReports /> : tab === "stats" ? <AdminStats /> : tab === "me" ? <Account /> : <AdminTechs />;
  } else if (role === "technician") {
    if (!techReady) return <TechHome />;
    tabs = [
      { key: "home", icon: "radar", label: t("nav_requests") },
      { key: "earn", icon: "chart-bar", label: t("nav_earn") },
      { key: "me", icon: "account-circle-outline", label: t("nav_profile") },
    ];
    body = tab === "earn" ? <TechEarnings /> : tab === "me" ? <Account /> : <TechHome />;
  } else {
    tabs = [
      { key: "home", icon: "map-marker-radius-outline", label: t("nav_home") },
      { key: "my", icon: "clipboard-text-outline", label: t("nav_my") },
      { key: "house", icon: "home-outline", label: t("nav_house") },
      { key: "me", icon: "account-circle-outline", label: t("nav_profile") },
    ];
    const goHome = () => setTab("home");
    body = tab === "my" ? <MyRequests goHome={goHome} /> : tab === "house" ? <HomeFile goHome={goHome} /> : tab === "me" ? <Account /> : <CustomerHome />;
  }
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{body}</View>
      <TabBar tabs={tabs} value={tab} onChange={setTab} />
    </View>
  );
}
