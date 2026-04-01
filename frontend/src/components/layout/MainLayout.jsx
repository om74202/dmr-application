import { Outlet, useNavigate } from "react-router-dom";
import AppHeader from "./AppHeader";
import { ToastProvider } from "../toast/ToastProvider";
import { logout } from "../../../axios/authApi";
import { useAuth } from "../../auth/AuthContext";
const routeTitleMap = {
  "/hr": {
    title: "HR Department Dashboard",
    subtitle: "Daily Attendance Summary & Workforce Management",
  },
  "/sales": {
    title: "Sales Department Dashboard",
    subtitle: "Daily Dispatch, Billing & Sales Summary",
  },
  "/purchase": {
    title: "Purchase Department Dashboard",
    subtitle: "Daily Procurement, GRN & Vendor Updates",
  },
  "/electrical": {
    title: "Electrical Department Dashboard",
    subtitle: "Daily electrical operations, maintenance & status updates",
  },
  "/power-plant": {
    title: "Power Plant Dashboard",
    subtitle: "Daily generation, utility performance & plant status",
  },
  "/main-production": {
    title: "Main Production Dashboard",
    subtitle: "Daily production output, process tracking & shift updates",
  },
  "/account/weight": {
    title: "Account Weight Dashboard",
    subtitle: "Daily weight records, account entries & dispatch tracking",
  },
  "/management": {
    title: "Manager Dashboard",
    subtitle: "Track submissions, approvals & exports",
  },
  "/management-dashboard": {
    title: "Management Dashboard",
    subtitle: "Department-wide summaries, insights & operational overview",
  },
};

export default function MainLayout() {
    const navigate = useNavigate();
  const { setUser ,user} = useAuth();

  const onLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error("Logout failed:", e);
    } finally {
      setUser(null); // ✅ THIS IS THE KEY
      navigate("/login", { replace: true });
    }
  };


  const dateLabel = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "2-digit",
  });


  return (
    <ToastProvider position="top-right">
      <div className="min-h-screen bg-slate-50">
      <AppHeader
  routeTitleMap={routeTitleMap}
  dateLabel={dateLabel}
  userName={user?.username}          // or full name if you have
  userEmail={user?.email || ""}      // optional
  onLogout={onLogout}
/>

      <Outlet />
    </div>
    </ToastProvider>
  );
}
