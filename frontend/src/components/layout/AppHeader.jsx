import React, { useMemo ,useState} from "react";
import { useLocation } from "react-router-dom";
import UsersModal from "../modals/userModal";
import { UserPlus } from "lucide-react";

function matchRouteTitle(pathname, routeTitleMap) {
  if (routeTitleMap[pathname]) return routeTitleMap[pathname];

  const wildcardKey = Object.keys(routeTitleMap).find((key) => {
    if (!key.endsWith("/*")) return false;
    const base = key.slice(0, -2);
    return pathname === base || pathname.startsWith(base + "/");
  });

  if (wildcardKey) return routeTitleMap[wildcardKey];
  return null;
}

function deriveInitials(nameOrEmail = "") {
  const s = String(nameOrEmail).trim();
  if (!s) return "U";

  // If it looks like an email, use first two chars of local part
  if (s.includes("@")) {
    const local = s.split("@")[0] || "";
    const parts = local.split(/[.\s_-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return local.slice(0, 2).toUpperCase();
  }

  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

export default function AppHeader({
  routeTitleMap = {},
  dateLabel,
  

  // NEW: pass userName if you have it
  userName = "",
  userEmail = "",

  // optional: if you still pass initials, we’ll use them; otherwise derive
  userInitials = "",

  onLogout,
  fallbackTitle = "Dashboard",
  fallbackSubtitle = "",
}) {
  const { pathname } = useLocation();
  const [usersOpen, setUsersOpen] = useState(false);

// show only on management page
const isManagement = pathname === "/management" || pathname.startsWith("/management/");

  const meta = useMemo(() => {
    return (
      matchRouteTitle(pathname, routeTitleMap) || {
        title: fallbackTitle,
        subtitle: fallbackSubtitle,
      }
    );
  }, [pathname, routeTitleMap, fallbackTitle, fallbackSubtitle]);

  const title = meta?.title || fallbackTitle;
  const subtitle = meta?.subtitle || fallbackSubtitle;

  const displayName = userName?.trim() || (userEmail ? userEmail.split("@")[0] : "User");
  const initials = (userInitials || deriveInitials(userName || userEmail)).toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 truncate">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center font-semibold rounded-xl border border-slate-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
              {dateLabel}
            </div>

            {/* User pill */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-gray-50 px-3 py-2">
              {/* ✅ Ring avatar */}
                <div className="h-7 w-7 rounded-full bg-blue-600 text-white text-xs font-semibold grid place-items-center">
                  {initials}
                </div>

              <div className="hidden md:block">
                <div className="text-sm font-semibold text-slate-900 leading-tight">
                  {displayName}
                </div>
                {userEmail ? (
                  <div className="text-xs text-slate-500 leading-tight">
                    {userEmail}
                  </div>
                ) : null}
              </div>
            </div>
            {isManagement ? (
  <button
    type="button"
    onClick={() => setUsersOpen(true)}
    className="h-11  inline-flex items-center gap-2 rounded-xl  bg-gray-200 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
  >
    <UserPlus size={18} />
    Users
  </button>
) : null}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="sm:hidden mt-3 flex items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700">
            {dateLabel}
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-gray-50 px-3 py-2">
            <div className="relative h-9 w-9 rounded-full bg-white ring-2 ring-blue-600 ring-offset-2 ring-offset-gray-50 grid place-items-center">
              <div className="h-8 w-8 rounded-full bg-blue-600 text-white text-xs font-semibold grid place-items-center">
                {initials}
              </div>
            </div>
            <div className="text-sm font-semibold text-slate-900">
              {displayName}
            </div>
          </div>
          <UsersModal
  open={usersOpen}
  onClose={() => setUsersOpen(false)}
  currentUserName={userName}
  currentUserEmail={userEmail}
/>
        </div>
      </div>
    </header>
  );
}
