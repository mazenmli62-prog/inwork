import { store } from "../data";
import CustomerHome from "../screens/CustomerHome";
import TechHome from "../screens/TechHome";

export default function Index() {
  return store.profile?.role === "technician" ? <TechHome /> : <CustomerHome />;
}
