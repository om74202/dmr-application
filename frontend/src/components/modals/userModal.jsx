import { useEffect, useMemo, useState } from "react";
import { createUserApi, fetchUsers } from "../../../axios/authApi";

const ROLES = ["USER", "MANAGER", "MASTER_MANAGER", "ADMIN"];
const DEPARTMENTS = [
  "HR",
  "SALES",
  "PURCHASE",
  "ACCOUNTS",
  "ELECTRICAL",
  "POWER_PLANT",
  "PRODUCTION",
  "MANAGEMENT",
];

function deriveInitials(nameOrEmail = "") {
  const s = String(nameOrEmail).trim();
  if (!s) return "U";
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

export default function UsersModal({
  open = false,
  onClose,
  currentUserName = "",
  currentUserEmail = "",
}) {
  const [usersLoading, setUsersLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [users, setUsers] = useState([]);

  // slide panel toggle
  const [showAdd, setShowAdd] = useState(false);

  // create form state
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("dmr");
  const [role, setRole] = useState("USER");
  const [department, setDepartment] = useState("HR");
  const [isActive, setIsActive] = useState(true);

  const currentDisplay = useMemo(() => {
    const name =
      currentUserName?.trim() ||
      (currentUserEmail ? currentUserEmail.split("@")[0] : "User");
    const initials = deriveInitials(currentUserName || currentUserEmail);
    return { name, initials };
  }, [currentUserName, currentUserEmail]);

  useEffect(() => {
    if (!open) return;

    setError("");
    setShowAdd(false);
    setUsersLoading(true);

    fetchUsers()
      .then((u) => setUsers(u))
      .catch((e) => setError(e?.response?.data?.message || "Failed to load users"))
      .finally(() => setUsersLoading(false));
  }, [open]);

  if (!open) return null;

  const resetForm = () => {
    setUsername("");
    setEmail("");
    setPassword("dmr");
    setRole("USER");
    setDepartment("HR");
    setIsActive(true);
  };

  const onCreate = async () => {
    setError("");
    if (!username.trim()) return setError("Username is required");
    if (!password || password.length < 4) {
      return setError("Password must be at least 4 characters");
    }

    setCreating(true);
    try {
      const newUser = await createUserApi({
        username: username.trim(),
        email: email.trim() || undefined,
        password,
        role,
        department,
        isActive,
      });

      setUsers((prev) => [newUser, ...prev]);
      resetForm();
      setShowAdd(false);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to create user");
    } finally {
      setCreating(false);
    }
  };

  const onRefresh = async () => {
    setError("");
    setUsersLoading(true);
    try {
      const u = await fetchUsers();
      setUsers(u);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* wrapper: shift down + allow page scroll if needed */}
      <div className="absolute inset-0 flex items-start justify-center overflow-y-auto px-4 pt-16 pb-8">
        {/* modal box: smaller + internal scrolling */}
        <div className="w-full max-w-2xl max-h-[75vh] flex flex-col rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
          {/* header (sticky) */}
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <div className="text-lg font-semibold text-slate-900">Users</div>
              <div className="text-sm text-slate-500">
                View users list and add new users
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-sm font-medium border border-slate-200 hover:bg-slate-50"
            >
              Close
            </button>
          </div>

          {/* body: scrolls */}
          <div className="p-5 overflow-y-auto">
            {/* top row */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
                <div className="h-10 w-10 rounded-full bg-blue-600 text-white text-sm font-semibold grid place-items-center">
                  {currentDisplay.initials}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {currentDisplay.name}
                  </div>
                  {currentUserEmail ? (
                    <div className="text-xs text-slate-500">{currentUserEmail}</div>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefresh}
                  className="rounded-xl px-3 py-2 text-sm border border-slate-200 hover:bg-slate-50"
                  disabled={usersLoading}
                >
                  {usersLoading ? "Refreshing..." : "Refresh"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setShowAdd(true);
                  }}
                  className="rounded-xl bg-indigo-600 text-white px-4 py-2 text-sm font-semibold hover:bg-indigo-700"
                >
                  Add user
                </button>
              </div>
            </div>

            {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}

            {/* sliding area (bounded height) */}
            <div className="mt-4 relative overflow-hidden rounded-2xl border border-slate-200">
              {/* List panel */}
              <div
                className={[
                  "p-4 transition-transform duration-300 ease-out",
                  showAdd ? "-translate-x-full" : "translate-x-0",
                ].join(" ")}
              >
                <div className="text-sm font-semibold text-slate-900">All users</div>

                <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-slate-200">
                  {usersLoading ? (
                    <div className="p-3 text-sm text-slate-500">Loading users...</div>
                  ) : users.length === 0 ? (
                    <div className="p-3 text-sm text-slate-500">No users found</div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {users.map((u) => (
                        <div key={u.id} className="p-3 flex items-center justify-between">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 truncate">
                              {u.username}
                              {!u.isActive ? (
                                <span className="ml-2 text-xs font-medium text-red-600">
                                  (inactive)
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs text-slate-500">
                              {u.role} · {u.department}
                              {u.email ? ` · ${u.email}` : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3 text-xs text-slate-500">
                  Passwords are stored hashed (passwordHash). You won’t see them here.
                </div>
              </div>

              {/* Add panel */}
              <div
                className={[
                  "absolute inset-0 p-4 transition-transform duration-300 ease-out bg-white",
                  showAdd ? "translate-x-0" : "translate-x-full",
                ].join(" ")}
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-900">Add user</div>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setShowAdd(false);
                    }}
                    className="rounded-xl px-3 py-2 text-sm border border-slate-200 hover:bg-slate-50"
                  >
                    Back
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-600">Username</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      placeholder="e.g. purchase"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-600">Email (optional)</label>
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      placeholder="e.g. purchase@company.com"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-600">Password</label>
                    <input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      placeholder="min 4 chars"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-600">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-600">Department</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-2">
                    <input
                      id="isActive"
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4"
                    />
                    <label htmlFor="isActive" className="text-sm text-slate-700">
                      Active
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onCreate}
                  disabled={creating}
                  className="mt-4 w-full rounded-xl bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create user"}
                </button>

                <div className="mt-3 text-xs text-slate-500">
                  Note: you can only create users here (no edit/delete).
                </div>
              </div>
            </div>
          </div>

          {/* footer (sticky) */}
          <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium border border-slate-200 hover:bg-slate-50"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}