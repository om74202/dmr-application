import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { departmentHomePath } from "./departmentHome";
import { useAuth } from "./AuthContext";

export default function ProtectedLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="p-6 text-sm text-slate-500">Loading...</div>;

  // not logged in
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // logged in but trying to access some other department page
  const home = departmentHomePath(user.department, user.role);
  const current = location.pathname;

  const isManager =
    user.role === "MANAGER" || user.role === "MASTER_MANAGER" || user.role === "ADMIN";

  // Managers can access anything (optional rule)
  if (!isManager && current !== home) {
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
}