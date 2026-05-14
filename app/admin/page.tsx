"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Layout } from "../components/Layout";
import { StatsCard } from "../components/admin/StatsCard";
import { UserChart } from "../components/admin/UserChart";
import { CustomSelect } from "../components/admin/CustomSelect";
import { CustomDatePicker } from "../components/admin/CustomDatePicker";

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  plan: string;
  planExpiresAt: string | null;
  customLimit: number | null;
  isAdmin: boolean;
  isSuspended: boolean;
  createdAt: string;
  _count: { usageLogs: number };
}

interface DashboardStats {
  totalUsers: number;
  activeToday: number;
  revenue: number;
  signups: { labels: string[]; data: number[] };
  plans: Record<string, number>;
}

function planStatusLabel(u: UserRow): { text: string; classes: string } {
  if (u.planExpiresAt && new Date(u.planExpiresAt) < new Date()) {
    return { text: "Expired", classes: "bg-error/15 text-error" };
  }
  if (u.customLimit !== null && u.customLimit !== undefined) {
    return { text: `${u.plan} · ${u.customLimit}/day`, classes: "bg-secondary/15 text-secondary" };
  }
  return { text: u.plan, classes: "bg-surface-container-high text-on-surface-variant" };
}

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.isAdmin ?? false;

  const [users, setUsers] = useState<UserRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordOpenId, setPasswordOpenId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [expiryEdits, setExpiryEdits] = useState<Record<string, string>>({});
  const [limitEdits, setLimitEdits] = useState<Record<string, string>>({});

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [signupAfter, setSignupAfter] = useState("");

  const [proPrice, setProPrice] = useState("9");
  const [lifetimePrice, setLifetimePrice] = useState("49");
  const [priceSaved, setPriceSaved] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setUsers(data);
      setSelectedIds(new Set());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [query]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      const data = await res.json();
      setStats(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/admin");
    }
    if (isAdmin) {
      fetchUsers();
      fetchStats();
    }
  }, [status, isAdmin, router, fetchUsers, fetchStats]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.planPrices) {
          try {
            const prices = JSON.parse(data.planPrices);
            if (prices.pro) setProPrice(String(prices.pro));
            if (prices.lifetime) setLifetimePrice(String(prices.lifetime));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, []);

  const savePrices = async () => {
    setPriceSaved(false);
    setError("");
    const res = await fetch("/api/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planPrices: JSON.stringify({
          pro: parseFloat(proPrice) || 9,
          lifetime: parseFloat(lifetimePrice) || 49,
        }),
      }),
    });
    if (res.ok) {
      setPriceSaved(true);
      setTimeout(() => setPriceSaved(false), 2000);
    } else {
      setError("Failed to save prices. Please try again.");
    }
  };

  const updatePlan = async (id: string, plan: string) => {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    fetchUsers();
  };

  const toggleSuspend = async (id: string, isSuspended: boolean) => {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSuspended }),
    });
    fetchUsers();
  };

  const deleteUser = async (id: string) => {
    if (!confirm("Delete this user permanently?")) return;
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    fetchUsers();
  };

  const resetPassword = async (id: string) => {
    setError("");
    setSuccessMsg("");
    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    const res = await fetch(`/api/admin/users/${id}/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    if (res.ok) {
      setPasswordOpenId(null);
      setNewPassword("");
      setSuccessMsg("Password updated successfully");
      setTimeout(() => setSuccessMsg(""), 3000);
    } else {
      setError("Failed to update password");
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === displayUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayUsers.map((u) => u.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const bulkSuspend = async () => {
    if (!selectedIds.size) return;
    await Promise.all(
      Array.from(selectedIds).map((id) =>
        fetch(`/api/admin/users/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isSuspended: true }),
        })
      )
    );
    setSelectedIds(new Set());
    fetchUsers();
  };

  const bulkDelete = async () => {
    if (!selectedIds.size) return;
    if (!confirm(`Delete ${selectedIds.size} users permanently?`)) return;
    await Promise.all(
      Array.from(selectedIds).map((id) =>
        fetch(`/api/admin/users/${id}`, { method: "DELETE" })
      )
    );
    setSelectedIds(new Set());
    fetchUsers();
  };

  if (status === "loading") {
    return (
      <Layout title="Admin Panel">
        <div className="flex items-center justify-center h-[60vh]">
          <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
        </div>
      </Layout>
    );
  }

  if (!isAdmin) {
    return (
      <Layout title="Admin Panel">
        <div className="flex items-center justify-center h-[60vh] text-on-surface-variant">
          Access denied.
        </div>
      </Layout>
    );
  }

  const displayUsers = users
    .filter((u) => {
      if (!signupAfter) return true;
      return new Date(u.createdAt) >= new Date(signupAfter + "T00:00:00");
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <Layout title="Admin Panel">
      <main className="flex-1 overflow-auto p-4 md:p-6">
        <div className="max-w-[1280px] mx-auto">
          <header className="mb-6 md:mb-8">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-[family-name:var(--font-space-grotesk)] text-3xl md:text-4xl font-bold text-on-surface mb-3"
            >
              Admin Panel
            </motion.h1>
            <p className="text-base md:text-lg text-on-surface-variant leading-relaxed">
              Manage users, plans, and pricing.
            </p>
          </header>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 text-error"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined">error</span>
                <span>{error}</span>
              </div>
            </motion.div>
          )}

          {successMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-success/10 border border-success/20 text-success"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined">check_circle</span>
                <span>{successMsg}</span>
              </div>
            </motion.div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <StatsCard
              title="Total Users"
              value={stats?.totalUsers ?? 0}
              icon="people"
              color="primary"
              delay={0}
            />
            <StatsCard
              title="Active Today"
              value={stats?.activeToday ?? 0}
              icon="trending_up"
              color="secondary"
              delay={0.05}
            />
            <StatsCard
              title="Revenue MTD"
              value={`$${stats?.revenue?.toFixed(2) ?? "0.00"}`}
              icon="payments"
              color="success"
              delay={0.1}
            />
            <StatsCard
              title="Support Tickets"
              value={0}
              icon="support_agent"
              color="error"
              delay={0.15}
            />
          </div>

          {/* Charts Section */}
          <div className="mb-6">
            <UserChart />
          </div>

          {/* User Management */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-primary">search</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                Users
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchUsers()}
                placeholder="Search by email or name..."
                className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
              />
              <div className="flex gap-2">
                <CustomDatePicker
                  value={signupAfter}
                  onChange={(val) => setSignupAfter(val)}
                  className="w-40"
                />
                <button
                  onClick={fetchUsers}
                  className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95"
                >
                  Search
                </button>
              </div>
            </div>

            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-on-surface-variant">
                  {selectedIds.size} selected
                </span>
                <button
                  onClick={bulkSuspend}
                  className="px-3 py-1.5 rounded-lg bg-warning/10 text-warning text-xs font-semibold hover:bg-warning/20 transition-all"
                >
                  Suspend
                </button>
                <button
                  onClick={bulkDelete}
                  className="px-3 py-1.5 rounded-lg bg-error/10 text-error text-xs font-semibold hover:bg-error/20 transition-all"
                >
                  Delete
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-on-surface-variant">
                        <th className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={displayUsers.length > 0 && selectedIds.size === displayUsers.length}
                            onChange={toggleSelectAll}
                            className="w-4 h-4 accent-primary rounded"
                          />
                        </th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Name</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Expires</th>
                        <th className="py-3 px-4">Limit</th>
                        <th className="py-3 px-4">Usage</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {displayUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <input
                              type="checkbox"
                              checked={selectedIds.has(u.id)}
                              onChange={() => toggleSelect(u.id)}
                              className="w-4 h-4 accent-primary rounded"
                            />
                          </td>
                          <td className="py-3 px-4 text-on-surface">{u.email}</td>
                          <td className="py-3 px-4 text-on-surface">{u.name || "—"}</td>
                          <td className="py-3 px-4">
                            <CustomSelect
                              value={u.plan}
                              options={[
                                { value: "guest", label: "Guest" },
                                { value: "free", label: "Free" },
                                { value: "pro", label: "Pro" },
                                { value: "lifetime", label: "Lifetime" },
                              ]}
                              onChange={(val) => updatePlan(u.id, val)}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <CustomDatePicker
                              value={expiryEdits[u.id] ?? (u.planExpiresAt ? u.planExpiresAt.split("T")[0] : "")}
                              onChange={(val) => {
                                setExpiryEdits((prev) => ({ ...prev, [u.id]: val }));
                                if (val !== undefined) {
                                  fetch(`/api/admin/users/${u.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ planExpiresAt: val || null }),
                                  }).then(() => fetchUsers());
                                }
                              }}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="number"
                              min="0"
                              placeholder="∞"
                              value={limitEdits[u.id] ?? (u.customLimit !== null ? u.customLimit : "")}
                              onChange={(e) => setLimitEdits((prev) => ({ ...prev, [u.id]: e.target.value }))}
                              onBlur={async () => {
                                const val = limitEdits[u.id];
                                if (val !== undefined) {
                                  await fetch(`/api/admin/users/${u.id}`, {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ customLimit: val === "" ? null : parseInt(val, 10) }),
                                  });
                                  fetchUsers();
                                }
                              }}
                              className="w-20 bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
                            />
                          </td>
                          <td className="py-3 px-4 text-on-surface-variant">{u._count.usageLogs}</td>
                          <td className="py-3 px-4">
                            {u.isSuspended ? (
                              <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-error/15 text-error">
                                Suspended
                              </span>
                            ) : u.isAdmin ? (
                              <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                                Admin
                              </span>
                            ) : (
                              <span className={`text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${planStatusLabel(u).classes}`}>
                                {planStatusLabel(u).text}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => toggleSuspend(u.id, !u.isSuspended)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  u.isSuspended
                                    ? "text-success hover:bg-success/10"
                                    : "text-warning hover:bg-warning/10"
                                }`}
                                title={u.isSuspended ? "Activate" : "Suspend"}
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {u.isSuspended ? "play_arrow" : "pause"}
                                </span>
                              </button>
                              <button
                                onClick={() => setPasswordOpenId(passwordOpenId === u.id ? null : u.id)}
                                className="p-1.5 rounded-lg text-secondary hover:bg-secondary/10 transition-colors"
                                title="Reset password"
                              >
                                <span className="material-symbols-outlined text-[18px]">key</span>
                              </button>
                              <button
                                onClick={() => deleteUser(u.id)}
                                className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                                title="Delete"
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            </div>
                            {passwordOpenId === u.id && (
                              <div className="mt-2 flex gap-2">
                                <input
                                  type="text"
                                  value={newPassword}
                                  onChange={(e) => setNewPassword(e.target.value)}
                                  placeholder="New password (min 6)"
                                  className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-on-surface placeholder:text-outline-variant focus:outline-none"
                                />
                                <button
                                  onClick={() => resetPassword(u.id)}
                                  className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:shadow-[0_0_10px_rgba(208,188,255,0.4)] transition-all"
                                >
                                  Save
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {displayUsers.length === 0 && (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-on-surface-variant">
                            No users found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="sm:hidden space-y-3">
                  {displayUsers.map((u) => (
                    <motion.div
                      key={u.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(u.id)}
                            onChange={() => toggleSelect(u.id)}
                            className="w-4 h-4 accent-primary rounded"
                          />
                          <div>
                            <p className="text-sm font-medium text-on-surface">{u.email}</p>
                            <p className="text-xs text-on-surface-variant">{u.name || "—"}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {u.isSuspended ? (
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-error/15 text-error">
                              Suspended
                            </span>
                          ) : u.isAdmin ? (
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                              Admin
                            </span>
                          ) : (
                            <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${planStatusLabel(u).classes}`}>
                              {planStatusLabel(u).text}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Plan</p>
                          <CustomSelect
                            value={u.plan}
                            options={[
                              { value: "guest", label: "Guest" },
                              { value: "free", label: "Free" },
                              { value: "pro", label: "Pro" },
                              { value: "lifetime", label: "Lifetime" },
                            ]}
                            onChange={(val) => updatePlan(u.id, val)}
                          />
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Expires</p>
                          <CustomDatePicker
                            value={expiryEdits[u.id] ?? (u.planExpiresAt ? u.planExpiresAt.split("T")[0] : "")}
                            onChange={(val) => {
                              setExpiryEdits((prev) => ({ ...prev, [u.id]: val }));
                              if (val !== undefined) {
                                fetch(`/api/admin/users/${u.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ planExpiresAt: val || null }),
                                }).then(() => fetchUsers());
                              }
                            }}
                          />
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Limit</p>
                          <input
                            type="number"
                            min="0"
                            placeholder="∞"
                            value={limitEdits[u.id] ?? (u.customLimit !== null ? u.customLimit : "")}
                            onChange={(e) => setLimitEdits((prev) => ({ ...prev, [u.id]: e.target.value }))}
                            onBlur={async () => {
                              const val = limitEdits[u.id];
                              if (val !== undefined) {
                                await fetch(`/api/admin/users/${u.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ customLimit: val === "" ? null : parseInt(val, 10) }),
                                });
                                fetchUsers();
                              }
                            }}
                            className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Usage</p>
                          <p className="text-sm text-on-surface font-medium">{u._count.usageLogs}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => toggleSuspend(u.id, !u.isSuspended)}
                            className={`p-2 rounded-lg transition-colors ${
                              u.isSuspended
                                ? "text-success hover:bg-success/10"
                                : "text-warning hover:bg-warning/10"
                            }`}
                            title={u.isSuspended ? "Activate" : "Suspend"}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {u.isSuspended ? "play_arrow" : "pause"}
                            </span>
                          </button>
                          <button
                            onClick={() => setPasswordOpenId(passwordOpenId === u.id ? null : u.id)}
                            className="p-2 rounded-lg text-secondary hover:bg-secondary/10 transition-colors"
                            title="Reset password"
                          >
                            <span className="material-symbols-outlined text-[18px]">key</span>
                          </button>
                          <button
                            onClick={() => deleteUser(u.id)}
                            className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                            title="Delete"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </div>

                      {passwordOpenId === u.id && (
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="New password (min 6)"
                            className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-on-surface placeholder:text-outline-variant focus:outline-none"
                          />
                          <button
                            onClick={() => resetPassword(u.id)}
                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:shadow-[0_0_10px_rgba(208,188,255,0.4)] transition-all"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {displayUsers.length === 0 && (
                    <p className="py-8 text-center text-on-surface-variant text-sm">No users found.</p>
                  )}
                </div>
              </>
            )}
          </motion.div>

          {/* Pricing Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-primary">payments</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                Pricing Settings
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Pro Plan Price (USD)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-on-surface font-semibold">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={proPrice}
                    onChange={(e) => setProPrice(e.target.value)}
                    className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                  />
                  <span className="text-on-surface-variant text-sm">/month</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Lifetime Plan Price (USD)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-on-surface font-semibold">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={lifetimePrice}
                    onChange={(e) => setLifetimePrice(e.target.value)}
                    className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                  />
                  <span className="text-on-surface-variant text-sm">one-time</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={savePrices}
                className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95"
              >
                Save Prices
              </button>
              {priceSaved && (
                <span className="text-sm text-success font-medium">Saved!</span>
              )}
            </div>
          </motion.div>

        </div>
      </main>
    </Layout>
  );
}
