"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Layout } from "../components/Layout";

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

  const [proPrice, setProPrice] = useState("9");
  const [lifetimePrice, setLifetimePrice] = useState("49");
  const [priceSaved, setPriceSaved] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setUsers(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/admin");
    }
    if (isAdmin) {
      fetchUsers();
    }
  }, [status, isAdmin, router, fetchUsers]);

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
      alert("Failed to save prices");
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
    if (!newPassword || newPassword.length < 6) {
      alert("Password must be at least 6 characters");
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
      alert("Password updated");
    } else {
      alert("Failed to update password");
    }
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
              Manage users, plans, and site configuration.
            </p>
          </header>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-primary">search</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                Users
              </h2>
            </div>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchUsers()}
                placeholder="Search by email or name..."
                className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
              />
              <button
                onClick={fetchUsers}
                className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95"
              >
                Search
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-on-surface-variant">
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
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4 text-on-surface">{u.email}</td>
                        <td className="py-3 px-4 text-on-surface">{u.name || "—"}</td>
                        <td className="py-3 px-4">
                          <select
                            value={u.plan}
                            onChange={(e) => updatePlan(u.id, e.target.value)}
                            className="bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
                          >
                            <option value="guest">guest</option>
                            <option value="free">free</option>
                            <option value="pro">pro</option>
                            <option value="lifetime">lifetime</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="date"
                            value={expiryEdits[u.id] ?? (u.planExpiresAt ? u.planExpiresAt.split("T")[0] : "")}
                            onChange={(e) => setExpiryEdits((prev) => ({ ...prev, [u.id]: e.target.value }))}
                            onBlur={async () => {
                              const val = expiryEdits[u.id];
                              if (val !== undefined) {
                                await fetch(`/api/admin/users/${u.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ planExpiresAt: val || null }),
                                });
                                fetchUsers();
                              }
                            }}
                            className="bg-surface-container-low border border-white/[0.08] rounded-lg px-2 py-1 text-xs text-on-surface focus:outline-none"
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
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-on-surface-variant">
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel rounded-2xl p-5 md:p-6"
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
