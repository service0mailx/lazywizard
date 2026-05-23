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

// Messages inbox
type MsgStatus = "all" | "unread" | "read" | "replied" | "archived";
interface ContactMsg {
  id: string;
  name: string | null;
  email: string;
  subject: string | null;
  message: string;
  status: string;
  reply: string | null;
  repliedAt: string | null;
  ipAddress: string | null;
  createdAt: string;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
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
  const [proOriginalPrice, setProOriginalPrice] = useState("");
  const [lifetimeOriginalPrice, setLifetimeOriginalPrice] = useState("");
  const [priceSaved, setPriceSaved] = useState(false);
  const [page, setPage] = useState(0);

  // Email settings state
  const [emailProvider, setEmailProvider] = useState<"smtp" | "resend">("smtp");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [emailFrom, setEmailFrom] = useState("");
  const [resendApiKey, setResendApiKey] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailTesting, setEmailTesting] = useState(false);
  const [emailTestResult, setEmailTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const PAGE_SIZE = 20;

  // Download Sources state
  type DlPlatform = "youtube" | "tiktok" | "facebook" | "instagram" | "twitter";
  const DL_PLATFORMS: DlPlatform[] = ["youtube", "tiktok", "facebook", "instagram", "twitter"];
  const [dlTab, setDlTab] = useState<DlPlatform>("youtube");
  const [dlCookies, setDlCookies] = useState<Record<DlPlatform, string>>({
    youtube: "", tiktok: "", facebook: "", instagram: "", twitter: "",
  });
  const [dlUsername, setDlUsername] = useState<Record<string, string>>({});
  const [dlPassword, setDlPassword] = useState<Record<string, string>>({});
  const [dlSleepInterval, setDlSleepInterval] = useState("1");
  const [dlRateLimit, setDlRateLimit] = useState("");
  const [dlStatus, setDlStatus] = useState<Record<DlPlatform, { hasCookies: boolean; hasCredentials: boolean }>>({
    youtube: { hasCookies: false, hasCredentials: false },
    tiktok: { hasCookies: false, hasCredentials: false },
    facebook: { hasCookies: false, hasCredentials: false },
    instagram: { hasCookies: false, hasCredentials: false },
    twitter: { hasCookies: false, hasCredentials: false },
  });
  const [dlSaved, setDlSaved] = useState(false);
  const [dlSaving, setDlSaving] = useState(false);
  const [dlTesting, setDlTesting] = useState(false);
  type DlTestResult = { ok: boolean; authenticated: boolean; cookiesSaved?: boolean; noAuth?: boolean; identity: string | null; title: string | null; error: string | null; warning?: string | null } | null;
  const [dlTestResult, setDlTestResult] = useState<DlTestResult>(null);

  // Messages inbox state
  const [msgTab, setMsgTab] = useState<MsgStatus>("all");
  const [msgSearch, setMsgSearch] = useState("");
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [msgTotal, setMsgTotal] = useState(0);
  const [msgUnread, setMsgUnread] = useState(0);
  const [msgLoading, setMsgLoading] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState<ContactMsg | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyResult, setReplyResult] = useState<{ sent: boolean; text: string } | null>(null);
  const [msgMobileDetail, setMsgMobileDetail] = useState(false);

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
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.planPrices) {
          try {
            const prices = JSON.parse(data.planPrices);
            if (prices.pro) setProPrice(String(prices.pro));
            if (prices.lifetime) setLifetimePrice(String(prices.lifetime));
            if (prices.proOriginal) setProOriginalPrice(String(prices.proOriginal));
            if (prices.lifetimeOriginal) setLifetimeOriginalPrice(String(prices.lifetimeOriginal));
          } catch { /* ignore */ }
        }
        if (data.emailProvider) setEmailProvider(data.emailProvider as "smtp" | "resend");
        if (data.smtpHost) setSmtpHost(data.smtpHost);
        if (data.smtpPort) setSmtpPort(data.smtpPort);
        if (data.smtpUser) setSmtpUser(data.smtpUser);
        if (data.smtpPass) setSmtpPass(data.smtpPass);
        if (data.emailFrom) setEmailFrom(data.emailFrom);
        if (data.resendApiKey) setResendApiKey(data.resendApiKey);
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
          ...(proOriginalPrice ? { proOriginal: parseFloat(proOriginalPrice) } : {}),
          ...(lifetimeOriginalPrice ? { lifetimeOriginal: parseFloat(lifetimeOriginalPrice) } : {}),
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

  const saveEmailConfig = async () => {
    setEmailSaving(true);
    setEmailSaved(false);
    const res = await fetch("/api/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailProvider, smtpHost, smtpPort, smtpUser, smtpPass, emailFrom, resendApiKey }),
    });
    setEmailSaving(false);
    if (res.ok) {
      setEmailSaved(true);
      setTimeout(() => setEmailSaved(false), 2500);
    } else {
      alert("Failed to save email settings");
    }
  };

  const testEmailConfig = async () => {
    setEmailTesting(true);
    setEmailTestResult(null);
    try {
      const res = await fetch("/api/admin/email-test", { method: "POST" });
      const data = await res.json();
      setEmailTestResult({ ok: res.ok && data.success, msg: data.message || (res.ok ? "Test email sent!" : "Failed to send") });
    } catch {
      setEmailTestResult({ ok: false, msg: "Request failed" });
    } finally {
      setEmailTesting(false);
    }
  };

  const fetchDlConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ytdlp-config");
      if (!res.ok) return;
      const data = await res.json();
      const cfg: Record<string, string> = data.config || {};
      setDlStatus(data.status || {});
      setDlCookies({
        youtube: cfg.ytdlp_cookies_youtube || "",
        tiktok: cfg.ytdlp_cookies_tiktok || "",
        facebook: cfg.ytdlp_cookies_facebook || "",
        instagram: cfg.ytdlp_cookies_instagram || "",
        twitter: cfg.ytdlp_cookies_twitter || "",
      });
      setDlUsername({
        facebook: cfg.ytdlp_username_facebook || "",
        instagram: cfg.ytdlp_username_instagram || "",
      });
      setDlPassword({
        facebook: cfg.ytdlp_password_facebook || "",
        instagram: cfg.ytdlp_password_instagram || "",
      });
      setDlSleepInterval(cfg.ytdlp_sleep_interval || "1");
      setDlRateLimit(cfg.ytdlp_rate_limit || "");
    } catch { /* ignore */ }
  }, []);

  const saveDlConfig = async () => {
    setDlSaving(true);
    setDlSaved(false);
    const body: Record<string, string> = {
      ytdlp_cookies_youtube: dlCookies.youtube,
      ytdlp_cookies_tiktok: dlCookies.tiktok,
      ytdlp_cookies_facebook: dlCookies.facebook,
      ytdlp_cookies_instagram: dlCookies.instagram,
      ytdlp_cookies_twitter: dlCookies.twitter,
      ytdlp_username_facebook: dlUsername.facebook || "",
      ytdlp_password_facebook: dlPassword.facebook || "",
      ytdlp_username_instagram: dlUsername.instagram || "",
      ytdlp_password_instagram: dlPassword.instagram || "",
      ytdlp_sleep_interval: dlSleepInterval,
      ytdlp_rate_limit: dlRateLimit,
    };
    const res = await fetch("/api/admin/ytdlp-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setDlSaved(true);
      setTimeout(() => setDlSaved(false), 2500);
      fetchDlConfig();
    }
    setDlSaving(false);
  };

  useEffect(() => {
    if (isAdmin) fetchDlConfig();
  }, [isAdmin, fetchDlConfig]);

  const testDlConfig = async () => {
    setDlTesting(true);
    setDlTestResult(null);
    const res = await fetch("/api/admin/ytdlp-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform: dlTab }),
    });
    const data = await res.json();
    setDlTestResult(data);
    setDlTesting(false);
  };

  const fetchMessages = useCallback(async () => {
    setMsgLoading(true);
    const params = new URLSearchParams({ status: msgTab, q: msgSearch });
    const data = await fetch(`/api/admin/messages?${params}`).then((r) => r.json());
    setMessages(data.messages || []);
    setMsgTotal(data.total || 0);
    setMsgUnread(data.unreadCount || 0);
    setMsgLoading(false);
  }, [msgTab, msgSearch]);

  useEffect(() => {
    if (isAdmin) fetchMessages();
  }, [isAdmin, msgTab, msgSearch, fetchMessages]);

  const markMsgStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setMessages((prev) => prev.map((m) => m.id === id ? { ...m, status } : m));
    if (selectedMsg?.id === id) setSelectedMsg((m) => m ? { ...m, status } : m);
    if (status === "read" || status === "replied" || status === "archived") {
      setMsgUnread((n) => Math.max(0, n - 1));
    }
  };

  const deleteMsg = async (id: string) => {
    await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (selectedMsg?.id === id) {
      setSelectedMsg(null);
      setReplyText("");
      setReplyResult(null);
      setMsgMobileDetail(false);
    }
  };

  const sendReply = async () => {
    if (!selectedMsg || !replyText.trim()) return;
    setReplying(true);
    setReplyResult(null);
    const data = await fetch(`/api/admin/messages/${selectedMsg.id}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply: replyText }),
    }).then((r) => r.json());
    setReplying(false);
    setReplyResult({
      sent: !!data.emailSent,
      text: data.emailSent ? "Reply sent via email ✓" : "Reply saved — no SMTP configured",
    });
    setSelectedMsg((m) => m ? { ...m, status: "replied", reply: replyText } : m);
    setMessages((prev) => prev.map((m) => m.id === selectedMsg.id ? { ...m, status: "replied" } : m));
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

  const filteredUsers = users
    .filter((u) => {
      if (!signupAfter) return true;
      return new Date(u.createdAt) >= new Date(signupAfter + "T00:00:00");
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const displayUsers = filteredUsers.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);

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

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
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

          {/* Plan Breakdown + Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <div className="lg:col-span-2">
              <UserChart />
            </div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="glass-panel rounded-2xl p-5 md:p-6"
            >
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/[0.06]">
                <span className="material-symbols-outlined text-secondary">pie_chart</span>
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface">Plan Distribution</h2>
              </div>
              {stats?.plans ? (
                <div className="space-y-3">
                  {Object.entries(stats.plans).map(([plan, count]) => {
                    const total = Object.values(stats.plans).reduce((a, b) => a + b, 0);
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const colors: Record<string, string> = {
                      free: "bg-primary/60",
                      pro: "bg-secondary/70",
                      lifetime: "bg-green-500/70",
                      guest: "bg-gray-500/50",
                    };
                    return (
                      <div key={plan}>
                        <div className="flex justify-between mb-1 text-sm">
                          <span className="capitalize text-on-surface font-medium">{plan}</span>
                          <span className="text-on-surface-variant">{count} · {pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${colors[plan] || "bg-primary/60"}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center justify-center py-8">
                  <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
                </div>
              )}
            </motion.div>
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

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/[0.06]">
                    <span className="text-xs text-on-surface-variant">
                      {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filteredUsers.length)} of {filteredUsers.length} users
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="px-3 py-1.5 rounded-lg bg-surface-container border border-white/[0.08] text-xs font-semibold text-on-surface disabled:opacity-40 hover:border-white/20 transition-colors"
                      >
                        Prev
                      </button>
                      <span className="text-xs text-on-surface-variant">{page + 1}/{totalPages}</span>
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={page >= totalPages - 1}
                        className="px-3 py-1.5 rounded-lg bg-surface-container border border-white/[0.08] text-xs font-semibold text-on-surface disabled:opacity-40 hover:border-white/20 transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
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

            <p className="text-xs text-on-surface-variant/50 mb-4">
              Set a <span className="text-amber-400 font-semibold">Sale Price</span> below the original to show an animated countdown on the pricing page (e.g. original $9 → sale $5 counts down visually).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Pro */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Pro Plan</p>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">Original Price (USD/month)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface font-semibold">$</span>
                    <input
                      type="number" min="0" step="0.01"
                      value={proOriginalPrice}
                      onChange={(e) => setProOriginalPrice(e.target.value)}
                      placeholder="e.g. 9"
                      className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                    />
                    <span className="text-on-surface-variant/50 text-xs">before discount</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">Sale Price (USD/month)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface font-semibold text-emerald-400">$</span>
                    <input
                      type="number" min="0" step="0.01"
                      value={proPrice}
                      onChange={(e) => setProPrice(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-emerald-500/20 rounded-lg px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                    <span className="text-on-surface-variant text-xs">/month</span>
                  </div>
                </div>
              </div>

              {/* Lifetime */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Lifetime Plan</p>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">Original Price (USD one-time)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface font-semibold">$</span>
                    <input
                      type="number" min="0" step="0.01"
                      value={lifetimeOriginalPrice}
                      onChange={(e) => setLifetimeOriginalPrice(e.target.value)}
                      placeholder="e.g. 99"
                      className="flex-1 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                    />
                    <span className="text-on-surface-variant/50 text-xs">before discount</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">Sale Price (USD one-time)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface font-semibold text-emerald-400">$</span>
                    <input
                      type="number" min="0" step="0.01"
                      value={lifetimePrice}
                      onChange={(e) => setLifetimePrice(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-emerald-500/20 rounded-lg px-3 py-2 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                    <span className="text-on-surface-variant text-xs">one-time</span>
                  </div>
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

          {/* Email Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-1">
              <span className="material-symbols-outlined text-primary">mail</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">Email Settings</h2>
            </div>
            <p className="text-xs text-on-surface-variant/60 mb-5">Configure how transactional emails (verification, replies) are sent.</p>

            {/* Provider toggle */}
            <div className="flex gap-2 mb-5">
              {(["smtp", "resend"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setEmailProvider(p)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${emailProvider === p ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"}`}
                >
                  {p === "smtp" ? "SMTP (Gmail)" : "Resend API"}
                </button>
              ))}
            </div>

            {emailProvider === "smtp" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">SMTP Host</label>
                  <input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder="smtp.gmail.com" />
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">SMTP Port</label>
                  <input value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder="587" />
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">SMTP Username</label>
                  <input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder="you@gmail.com" />
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant/70 mb-1">App Password</label>
                  <input type="password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder="xxxx xxxx xxxx xxxx" />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-on-surface-variant/70 mb-1">Resend API Key</label>
                <input type="password" value={resendApiKey} onChange={(e) => setResendApiKey(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder="re_..." />
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs text-on-surface-variant/70 mb-1">From Address</label>
              <input value={emailFrom} onChange={(e) => setEmailFrom(e.target.value)} className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary/50" placeholder='LazyWizard <noreply@lazywizard.app>' />
            </div>

            <div className="flex items-center gap-3 mt-4 flex-wrap">
              <button
                onClick={saveEmailConfig}
                disabled={emailSaving}
                className="px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95 disabled:opacity-50"
              >
                {emailSaving ? "Saving…" : "Save Settings"}
              </button>
              <button
                onClick={testEmailConfig}
                disabled={emailTesting}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high border border-white/[0.08] text-on-surface text-sm font-semibold hover:bg-surface-container-highest transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                {emailTesting ? "Sending…" : "Send Test Email"}
              </button>
              {emailSaved && <span className="text-sm text-emerald-400 font-medium">Saved!</span>}
              {emailTestResult && (
                <span className={`text-sm font-medium ${emailTestResult.ok ? "text-emerald-400" : "text-red-400"}`}>
                  {emailTestResult.msg}
                </span>
              )}
            </div>
          </motion.div>

          {/* Download Sources */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-1">
              <span className="material-symbols-outlined text-secondary">download</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                Download Sources
              </h2>
            </div>
            <p className="text-xs text-on-surface-variant/60 mb-5">
              Configure yt-dlp authentication to prevent IP bans. Cookies (Netscape format, exported from a logged-in browser) are the most reliable method.
            </p>

            {/* Platform tabs */}
            <div className="flex gap-1 mb-5 overflow-x-auto pb-1">
              {DL_PLATFORMS.map((p) => {
                const s = dlStatus[p];
                const dot = s?.hasCookies ? "bg-success" : s?.hasCredentials ? "bg-warning" : "bg-white/20";
                return (
                  <button
                    key={p}
                    onClick={() => setDlTab(p)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all capitalize ${
                      dlTab === p ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    {p}
                  </button>
                );
              })}
            </div>

            {/* Cookie textarea */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                Cookies (Netscape format)
                <span className="ml-2 text-[10px] font-normal text-on-surface-variant/50">
                  Export via browser extension: &quot;Get cookies.txt LOCALLY&quot;
                </span>
              </label>
              <textarea
                rows={6}
                value={dlCookies[dlTab]}
                onChange={(e) => setDlCookies((prev) => ({ ...prev, [dlTab]: e.target.value }))}
                placeholder={"# Netscape HTTP Cookie File\n# Paste your cookies here..."}
                className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-3 text-xs text-on-surface font-mono placeholder:text-outline-variant/50 focus:outline-none focus:border-secondary/50 transition-all resize-y"
              />
              <p className="text-[11px] text-on-surface-variant/50 mt-1">
                Leaving this blank removes the cookie file and falls back to unauthenticated downloads.
              </p>
            </div>

            {/* Username/Password — only for Facebook & Instagram */}
            {(dlTab === "facebook" || dlTab === "instagram") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                    Username / Email
                    <span className="ml-2 text-[10px] font-normal text-on-surface-variant/50">(fallback if no cookies)</span>
                  </label>
                  <input
                    type="text"
                    value={dlUsername[dlTab] || ""}
                    onChange={(e) => setDlUsername((prev) => ({ ...prev, [dlTab]: e.target.value }))}
                    placeholder={`${dlTab} username or email`}
                    className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-on-surface-variant mb-1.5">Password</label>
                  <input
                    type="password"
                    value={dlPassword[dlTab] === "***" ? "" : (dlPassword[dlTab] || "")}
                    onChange={(e) => setDlPassword((prev) => ({ ...prev, [dlTab]: e.target.value }))}
                    placeholder={dlPassword[dlTab] === "***" ? "••••••• (saved)" : "password"}
                    className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Rate limiting */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 pt-4 border-t border-white/[0.06]">
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Sleep Between Requests (seconds)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={dlSleepInterval}
                  onChange={(e) => setDlSleepInterval(e.target.value)}
                  className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                />
                <p className="text-[11px] text-on-surface-variant/50 mt-1">Delay between downloads. Recommended: 1–2s</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-on-surface-variant mb-1.5">
                  Bandwidth Limit
                </label>
                <input
                  type="text"
                  value={dlRateLimit}
                  onChange={(e) => setDlRateLimit(e.target.value)}
                  placeholder="e.g. 5M, 500K (blank = unlimited)"
                  className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-4 py-2.5 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
                />
                <p className="text-[11px] text-on-surface-variant/50 mt-1">Cap bandwidth per download stream</p>
              </div>
            </div>

            {/* Status indicators */}
            <div className="flex flex-wrap gap-2 mb-5">
              {DL_PLATFORMS.map((p) => {
                const s = dlStatus[p];
                const label = s?.hasCookies ? "Cookies" : s?.hasCredentials ? "Credentials" : "Not configured";
                const cls = s?.hasCookies
                  ? "bg-success/10 border-success/20 text-success"
                  : s?.hasCredentials
                  ? "bg-warning/10 border-warning/20 text-warning"
                  : "bg-white/[0.03] border-white/[0.06] text-on-surface-variant/50";
                return (
                  <span key={p} className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${cls} capitalize`}>
                    {p}: {label}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={saveDlConfig}
                disabled={dlSaving}
                className="px-4 py-2.5 rounded-lg bg-secondary text-on-secondary text-sm font-semibold hover:shadow-[0_0_15px_rgba(80,215,240,0.4)] transition-all active:scale-95 disabled:opacity-50"
              >
                {dlSaving ? "Saving..." : "Save Configuration"}
              </button>
              <button
                onClick={testDlConfig}
                disabled={dlTesting}
                className="px-4 py-2.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-on-surface text-sm font-semibold hover:bg-white/[0.08] transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">wifi_tethering</span>
                {dlTesting ? "Testing..." : `Test ${dlTab}`}
              </button>
              {dlSaved && (
                <span className="text-sm text-success font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Saved & cookie files updated
                </span>
              )}
            </div>

            {/* Test result */}
            {dlTestResult && (
              <div className={`mt-4 p-4 rounded-xl border text-sm ${
                dlTestResult.authenticated
                  ? "bg-success/10 border-success/20 text-success"
                  : dlTestResult.ok
                  ? "bg-primary/10 border-primary/20 text-primary"
                  : dlTestResult.warning && !dlTestResult.error
                  ? "bg-warning/10 border-warning/20 text-warning"
                  : "bg-error/10 border-error/20 text-error"
              }`}>
                <div className="flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {dlTestResult.authenticated ? "verified" : dlTestResult.ok ? "check_circle" : dlTestResult.warning ? "warning" : "error"}
                  </span>
                  <div>
                    {dlTestResult.authenticated && (
                      <>
                        <p className="font-semibold">Authenticated ✓</p>
                        {dlTestResult.identity && <p className="text-xs opacity-80 mt-0.5">Channel: {dlTestResult.identity}</p>}
                        {dlTestResult.title && <p className="text-xs opacity-70 mt-0.5">Test video: {dlTestResult.title}</p>}
                        {dlTestResult.warning && <p className="text-xs opacity-60 mt-1">{dlTestResult.warning}</p>}
                      </>
                    )}
                    {!dlTestResult.authenticated && dlTestResult.ok && (
                      <>
                        <p className="font-semibold">Working (unauthenticated)</p>
                        {dlTestResult.identity && <p className="text-xs opacity-80 mt-0.5">Channel: {dlTestResult.identity}</p>}
                        {dlTestResult.title && <p className="text-xs opacity-70 mt-0.5">Test video: {dlTestResult.title}</p>}
                        {dlTestResult.warning && <p className="text-xs opacity-70 mt-1">{dlTestResult.warning}</p>}
                      </>
                    )}
                    {!dlTestResult.ok && dlTestResult.warning && !dlTestResult.error && (
                      <>
                        <p className="font-semibold">Platform limitation</p>
                        <p className="text-xs opacity-80 mt-0.5">{dlTestResult.warning}</p>
                      </>
                    )}
                    {!dlTestResult.ok && dlTestResult.error && (
                      <>
                        <p className="font-semibold">Test failed</p>
                        <p className="text-xs opacity-80 mt-0.5">{dlTestResult.error}</p>
                        {dlTestResult.warning && <p className="text-xs opacity-60 mt-1">{dlTestResult.warning}</p>}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Messages Inbox */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="glass-panel rounded-2xl p-5 md:p-6 mb-6"
          >
            <div className="flex items-center gap-3 mb-1">
              <span className="material-symbols-outlined text-primary">mail</span>
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold text-on-surface">
                Messages
              </h2>
              {msgUnread > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                  {msgUnread} unread
                </span>
              )}
            </div>
            <p className="text-xs text-on-surface-variant/60 mb-5">
              Contact form submissions from users and visitors.
            </p>

            {/* Status filter tabs + search */}
            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <div className="flex gap-1 overflow-x-auto pb-1 flex-1">
                {(["all", "unread", "read", "replied", "archived"] as MsgStatus[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => { setMsgTab(tab); setSelectedMsg(null); setMsgMobileDetail(false); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all capitalize ${
                      msgTab === tab ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {tab}
                    {tab === "unread" && msgUnread > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                    )}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                placeholder="Search messages..."
                className="sm:w-52 bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 transition-all"
              />
            </div>

            {/* Two-column layout: list + detail */}
            <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 min-h-[320px]">
              {/* Message list — hidden on mobile when detail is open */}
              <div className={`${msgMobileDetail ? "hidden lg:block" : "block"} overflow-y-auto max-h-[520px] space-y-1 pr-1`}>
                {msgLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-on-surface-variant gap-3">
                    <span className="material-symbols-outlined text-4xl opacity-30">mail</span>
                    <p className="text-sm">
                      {msgTab === "unread" ? "No unread messages" :
                       msgTab === "read" ? "No read messages" :
                       msgTab === "replied" ? "No replied messages" :
                       msgTab === "archived" ? "No archived messages" :
                       msgSearch ? "No messages match your search" : "No messages yet"}
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <button
                      key={msg.id}
                      onClick={() => {
                        setSelectedMsg(msg);
                        setReplyText(msg.reply || "");
                        setReplyResult(null);
                        setMsgMobileDetail(true);
                        if (msg.status === "unread") {
                          markMsgStatus(msg.id, "read");
                        }
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        selectedMsg?.id === msg.id
                          ? "bg-primary/10 border-primary/30"
                          : "bg-surface-container-low/40 border-white/[0.06] hover:bg-surface-container-low hover:border-white/[0.12]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold text-sm flex items-center justify-center shrink-0 uppercase">
                          {(msg.name || msg.email).charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className={`text-sm font-semibold truncate ${msg.status === "unread" ? "text-on-surface" : "text-on-surface/80"}`}>
                              {msg.name || msg.email}
                            </span>
                            <span className="text-[10px] text-on-surface-variant/60 shrink-0">{timeAgo(msg.createdAt)}</span>
                          </div>
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-xs text-on-surface-variant/70 truncate">{msg.email}</span>
                            {msg.subject && msg.subject !== "General" && (
                              <>
                                <span className="text-on-surface-variant/30">·</span>
                                <span className="text-xs text-on-surface-variant/70 truncate">{msg.subject}</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-on-surface-variant/60 truncate">{msg.message.slice(0, 80)}</p>
                            <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${
                              msg.status === "unread" ? "bg-primary/15 text-primary" :
                              msg.status === "replied" ? "bg-emerald-500/15 text-emerald-400" :
                              msg.status === "archived" ? "bg-surface-container text-on-surface-variant/50" :
                              "bg-surface-container text-on-surface-variant"
                            }`}>
                              {msg.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
                {msgTotal > 20 && !msgLoading && (
                  <p className="text-[10px] text-on-surface-variant/50 text-center py-2">
                    Showing 20 of {msgTotal} messages
                  </p>
                )}
              </div>

              {/* Detail pane */}
              <div className={`${msgMobileDetail ? "block" : "hidden lg:block"}`}>
                {!selectedMsg ? (
                  <div className="hidden lg:flex flex-col items-center justify-center h-full min-h-[240px] text-on-surface-variant gap-3 border border-white/[0.06] rounded-xl">
                    <span className="material-symbols-outlined text-4xl opacity-20">mark_email_read</span>
                    <p className="text-sm opacity-60">Select a message to view</p>
                  </div>
                ) : (
                  <div className="border border-white/[0.08] rounded-xl p-4 space-y-4">
                    {/* Mobile back button */}
                    <button
                      onClick={() => { setSelectedMsg(null); setMsgMobileDetail(false); }}
                      className="flex lg:hidden items-center gap-1.5 text-xs text-on-surface-variant hover:text-on-surface transition-colors mb-2"
                    >
                      <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                      Back to list
                    </button>

                    {/* Message header */}
                    <div className="space-y-1 pb-3 border-b border-white/[0.06]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-on-surface">
                            {selectedMsg.name ? `${selectedMsg.name} <${selectedMsg.email}>` : selectedMsg.email}
                          </p>
                          {selectedMsg.subject && (
                            <p className="text-xs text-on-surface-variant mt-0.5">Subject: {selectedMsg.subject}</p>
                          )}
                          <p className="text-xs text-on-surface-variant/60 mt-0.5">
                            {new Date(selectedMsg.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                            {" · "}{new Date(selectedMsg.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                          {selectedMsg.ipAddress && (
                            <p className="text-[10px] text-on-surface-variant/40 mt-0.5">IP: {selectedMsg.ipAddress}</p>
                          )}
                        </div>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full shrink-0 ${
                          selectedMsg.status === "unread" ? "bg-primary/15 text-primary" :
                          selectedMsg.status === "replied" ? "bg-emerald-500/15 text-emerald-400" :
                          selectedMsg.status === "archived" ? "bg-surface-container text-on-surface-variant/50" :
                          "bg-surface-container text-on-surface-variant"
                        }`}>
                          {selectedMsg.status}
                        </span>
                      </div>
                    </div>

                    {/* Message body */}
                    <div className="bg-surface-container-low/40 rounded-lg p-3">
                      <p className="text-sm text-on-surface whitespace-pre-wrap leading-relaxed">{selectedMsg.message}</p>
                    </div>

                    {/* Existing reply */}
                    {selectedMsg.reply && (
                      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">Your reply</p>
                        <p className="text-sm text-on-surface whitespace-pre-wrap leading-relaxed">{selectedMsg.reply}</p>
                        {selectedMsg.repliedAt && (
                          <p className="text-[10px] text-on-surface-variant/50 mt-1">{timeAgo(selectedMsg.repliedAt)}</p>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMsg.status !== "read" && selectedMsg.status !== "replied" && (
                        <button
                          onClick={() => markMsgStatus(selectedMsg.id, "read")}
                          className="px-3 py-1.5 rounded-lg bg-surface-container border border-white/[0.08] text-xs font-semibold text-on-surface hover:border-white/20 transition-all flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[14px]">mark_email_read</span>
                          Mark Read
                        </button>
                      )}
                      {selectedMsg.status !== "archived" && (
                        <button
                          onClick={() => markMsgStatus(selectedMsg.id, "archived")}
                          className="px-3 py-1.5 rounded-lg bg-surface-container border border-white/[0.08] text-xs font-semibold text-on-surface-variant hover:border-white/20 transition-all flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[14px]">archive</span>
                          Archive
                        </button>
                      )}
                      {selectedMsg.status === "archived" && (
                        <button
                          onClick={() => markMsgStatus(selectedMsg.id, "read")}
                          className="px-3 py-1.5 rounded-lg bg-surface-container border border-white/[0.08] text-xs font-semibold text-on-surface-variant hover:border-white/20 transition-all flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[14px]">unarchive</span>
                          Unarchive
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm("Delete this message permanently?")) deleteMsg(selectedMsg.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-error/10 border border-error/20 text-xs font-semibold text-error hover:bg-error/20 transition-all flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[14px]">delete</span>
                        Delete
                      </button>
                    </div>

                    {/* Reply section */}
                    <div className="pt-3 border-t border-white/[0.06] space-y-2">
                      <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                        Reply to {selectedMsg.name || selectedMsg.email}
                      </label>
                      <textarea
                        rows={4}
                        value={replyText}
                        onChange={(e) => { setReplyText(e.target.value); setReplyResult(null); }}
                        placeholder="Type your reply..."
                        className="w-full bg-surface-container-low border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-on-surface placeholder:text-outline-variant/50 focus:outline-none focus:border-secondary/50 transition-all resize-y"
                      />
                      <div className="flex items-center gap-3">
                        <button
                          onClick={sendReply}
                          disabled={replying || !replyText.trim()}
                          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[16px]">send</span>
                          {replying ? "Sending..." : "Send Reply"}
                        </button>
                        {replyResult && (
                          <span className={`text-xs font-medium ${replyResult.sent ? "text-emerald-400" : "text-on-surface-variant"}`}>
                            {replyResult.text}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

        </div>
      </main>
    </Layout>
  );
}
