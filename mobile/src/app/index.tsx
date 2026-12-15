import { store } from "../data";
import CustomerHome from "../screens/CustomerHome";
import HomeScreen from "../screens/HomeScreen";

export default function Index() {
  return store.profile?.role === "technician" ? <HomeScreen /> : <CustomerHome />;
}
