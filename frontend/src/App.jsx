import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/managementDashboard/ManagementDashboard";
import Login from "./pages/Login/Login"
import HrDashboard from "./pages/forms/HrDashboard";
import './App.css';
import SalesDashboard from "./pages/forms/SalesDashboard";
import PurchaseDashboard from "./pages/forms/PurchaseDashboard";
import AccountWeightDashboard from "./pages/forms/AccountWeightDashboard";
import ElectricityDepartmentDashboard from "./pages/forms/ElectricalDepartmentDashboard";
import { PowerOffIcon } from "lucide-react";
import PowerPlantDashboard from "./pages/forms/PowerPlantDashboard";
import MainProduction from "./pages/forms/MainProductionDashboard";
import ManagementDashboard from "./pages/forms/ManagementDashboard";
import ProtectedLayout from "./auth/protectedRoute";

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />

      {/* Protected layout */}
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<MainLayout />}>
        <Route path="hr" element={<HrDashboard />} />
        <Route path="sales" element={<SalesDashboard/>} />
        <Route path="electrical" element={<ElectricityDepartmentDashboard/>}/>
        <Route path="power-plant" element={<PowerPlantDashboard/>}/>
        <Route path="management" element={<ManagementDashboard/>}/>
        <Route path="main-production" element={<MainProduction/>}/>
        <Route path="account/weight" element={<AccountWeightDashboard/>} />
        <Route path="purchase" element={<PurchaseDashboard/>} />
        <Route path="management-dashboard" element={<Dashboard />} />

        {/* default inside /app */}
        <Route index element={<Navigate to="hr" replace />} />
      </Route>
      </Route>

      {/* root redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* 404 */}
      <Route path="*" element={<div className="p-6">Not found</div>} />
    </Routes>
  );
}

export default App;