"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Plus, Trash2 } from "lucide-react";
import { Logo } from "./Logo";
import { useChatStore } from "../hooks/useChat";
import { useSessionStore } from "../hooks/useSessionStore";
import { useSessionCleanup } from "../hooks/useSessionCleanup";
import { useGuestSession } from "../hooks/useGuestSession";
import { useLogoStore } from "../hooks/useLogo";

interface LayoutProps {
  children: React.ReactNode;
  onNewChat?: () => void;
  title?: string;
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard", href: "/dashboard" },
  { id: "history", label: "History", icon: "history", href: "/history" },
  { id: "billing", label: "Billing", icon: "receipt_long", href: "/billing" },
  { id: "chat", label: "AI Chat", icon: "forum", href: "/chat" },
  { id: "prompt-builder", label: "Prompt Builder", icon: "auto_fix_high", href: "/prompt-builder" },
  { id: "image", label: "Image Gen", icon: "image", href: "/image" },
  { id: "image-tools", label: "Image Tools", icon: "photo_size_select_large", href: "/image-tools" },
  { id: "video-converter", label: "Video Converter", icon: "video_settings", href: "/video-converter" },
  { id: "document-converter", label: "Doc Converter", icon: "description", href: "/document-converter" },
  { id: "downloader", label: "Downloader", icon: "download", href: "/downloader" },
  { id: "transcript", label: "Transcribe", icon: "graphic_eq", href: "/transcript" },
  { id: "spotify", label: "Spotify", icon: "music_note", href: "/spotify" },
  { id: "subtitle", label: "Subtitles", icon: "subtitles", href: "/subtitle" },
  { id: "script-writer", label: "Script Writer", icon: "edit_note", href: "/script-writer" },
  { id: "repurpose", label: "Repurpose", icon: "recycling", href: "/repurpose" },
  { id: "vocal-remover", label: "Vocal Remover", icon: "music_off", href: "/vocal-remover" },
  { id: "pricing", label: "Pricing", icon: "payments", href: "/pricing" },
];

const navSections: { label: string | null; ids: string[] }[] = [
  { label: null, ids: ["dashboard", "history", "billing"] },
  { label: "TOOLS", ids: ["chat", "prompt-builder", "image", "image-tools", "video-converter", "document-converter", "downloader", "transcript", "spotify"] },
  { label: "CREATOR", ids: ["subtitle", "script-writer", "repurpose", "vocal-remover"] },
  { label: "ACCOUNT", ids: ["pricing"] },
];

export function Layout({ children, onNewChat, title }: LayoutProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  // Keep layout space reserved during loading to prevent 256px content shift
  const hasLayout = status !== "unauthenticated";
  const { clearMessages } = useChatStore();
  const { siteName, setSiteName, setLogoStyle } = useSessionStore();
  const { setLogo } = useLogoStore();
  useSessionCleanup();
  useGuestSession();

  useLayoutEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.siteName) setSiteName(data.siteName);
        if (data.logoStyle) {
          setLogoStyle(data.logoStyle);
          setLogo(data.logoStyle);
        }
      })
      .catch(() => {});
  }, [setSiteName, setLogoStyle, setLogo]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchIndex, setSearchIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredItems = searchQuery.trim()
    ? navItems.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  useEffect(() => {
    setSearchIndex(-1);
  }, [filteredItems.length]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { setSearchQuery(""); return; }
    if (!filteredItems.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSearchIndex((i) => Math.min(i + 1, filteredItems.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSearchIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && searchIndex >= 0) {
      e.preventDefault();
      router.push(filteredItems[searchIndex].href);
      setSearchQuery("");
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const handleNewPrompt = () => {
    clearMessages();
    onNewChat?.();
    setIsOpen(false);
    router.push("/chat");
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Mobile hamburger — authenticated users only */}
      {isAuthenticated && (
        <button
          className="fixed top-4 left-4 z-[60] lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container/50 backdrop-blur-lg border border-outline-variant/30 text-on-surface hover:bg-surface-container transition-colors active:scale-95 duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
        >
          <span className="material-symbols-outlined text-[20px]">{isOpen ? "close" : "menu"}</span>
        </button>
      )}

      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && hasLayout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar — authenticated users only */}
      {isAuthenticated && <motion.aside
        initial={false}
        animate={{ x: isMobile ? (isOpen ? 256 : 0) : 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed inset-y-0 left-0 z-50 w-64 flex flex-col -translate-x-full lg:translate-x-0 bg-surface-container/60 backdrop-blur-xl border-r border-white/10 shadow-xl"
      >
        <div className="flex items-center gap-3 p-6">
          <Link href="/" className="flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40 rounded-lg" aria-label="Go to home">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shrink-0">
              <Logo className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-on-surface">
              {siteName}
            </span>
          </Link>
        </div>

        {isAuthenticated && (
          <div className="mb-6 px-6">
            <p className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-[0.12em] mb-1">
              Workspace
            </p>
            <p className="text-sm text-secondary font-medium capitalize">
              {session?.user?.plan ? `${session.user.plan} Plan` : "Free Plan"}
            </p>
          </div>
        )}

        {isAuthenticated && (
          <div className="px-4 mb-4">
            <button
              onClick={handleNewPrompt}
              className="w-full py-2 px-4 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm flex items-center justify-center gap-2 hover:shadow-[0_0_15px_rgba(208,188,255,0.4)] transition-all active:scale-95"
            >
              <Plus className="h-4 w-4" />
              New Prompt
            </button>
          </div>
        )}

        <nav className="flex flex-col px-3 flex-grow overflow-y-auto">
          {navSections.map((section) => {
            const sectionItems = navItems
              .filter((item) => section.ids.includes(item.id))
              .filter((item) => !(isAuthenticated && item.id === "pricing"));
            if (!sectionItems.length) return null;
            return (
              <div key={section.label ?? "top"} className="mb-1">
                {section.label && (
                  <p className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-[0.14em] px-4 pt-4 pb-1.5">
                    {section.label}
                  </p>
                )}
                {sectionItems.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.04, duration: 0.3 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ease-in-out text-[14px] ${
                        isActive(item.href)
                          ? "bg-primary-container/20 text-primary font-bold border-l-4 border-primary"
                          : "text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary border-l-4 border-transparent"
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[20px]"
                        style={isActive(item.href) ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            );
          })}
          {isAuthenticated && session?.user?.isAdmin && (
            <motion.div
              initial={false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: navItems.length * 0.04, duration: 0.3 }}
            >
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 ease-in-out text-[14px] ${
                  pathname === "/admin"
                    ? "bg-error-container/20 text-error font-bold border-l-4 border-error"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary border-l-4 border-transparent"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
                <span>Admin Panel</span>
              </Link>
            </motion.div>
          )}
        </nav>

        <div className="mt-auto border-t border-white/5 pt-4 px-3 pb-6">
          {isAuthenticated && session?.user && (
            <Link href="/user" className="mb-3 px-4 py-2 block hover:bg-white/[0.04] rounded-xl transition-colors">
              <p className="text-sm font-medium text-on-surface truncate">
                {session.user.name || session.user.email}
              </p>
              <p className="text-xs text-on-surface-variant capitalize">
                {session.user.plan || "free"} plan
              </p>
            </Link>
          )}

          <nav className="flex flex-col gap-1">
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2 text-on-surface-variant hover:text-on-surface hover:bg-secondary-container/10 hover:text-secondary rounded-xl transition-all duration-300 ease-in-out text-[14px]"
            >
              <span className="material-symbols-outlined text-[20px]">contact_support</span>
              Support
            </Link>
          </nav>

          {isAuthenticated ? (
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="mt-4 w-full flex items-center gap-2 px-4 py-2.5 text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04] rounded-xl transition-colors text-sm font-medium"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Log out
            </button>
          ) : (
            <Link
              href={`/login?callbackUrl=${pathname}`}
              className="mt-4 block w-full text-center py-2.5 px-4 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
            >
              Sign In
            </Link>
          )}

          {onNewChat && (
            <button
              onClick={() => {
                clearMessages();
                setIsOpen(false);
              }}
              className="mt-2 w-full flex items-center gap-2 px-4 py-2.5 text-destructive hover:bg-destructive/10 rounded-xl transition-colors text-sm font-medium"
            >
              <Trash2 className="h-4 w-4" />
              Clear all chats
            </button>
          )}
        </div>
      </motion.aside>}

      {/* Main content area — no sidebar margin for guests */}
      <div className={`flex-1 flex flex-col min-w-0 relative overflow-hidden ${hasLayout ? "lg:ml-64" : ""}`}>
        {/* Ambient glow orbs */}
        <div className="absolute w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(110,56,255,0.10)_0%,transparent_70%)] rounded-full -top-[200px] -left-[200px] pointer-events-none z-0" />
        <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(66,133,244,0.07)_0%,transparent_70%)] rounded-full top-[20%] -right-[200px] pointer-events-none z-0" />
        <div className="absolute w-[400px] h-[400px] bg-[radial-gradient(circle,rgba(110,56,255,0.07)_0%,transparent_70%)] rounded-full -bottom-[200px] left-[10%] pointer-events-none z-0" />

        {/* Top header — stitch design: h-[72px], px-6 py-4, surface/80 */}
        <header className={`fixed top-0 left-0 w-full z-30 flex items-center justify-between px-4 lg:px-6 py-3 lg:py-4 bg-surface/80 backdrop-blur-lg border-b border-outline-variant/20 h-[60px] lg:h-[72px] ${hasLayout ? "lg:pl-64" : ""}`}>
          {/* Left — page title or logo */}
          <div className={`flex items-center gap-3 min-w-0 ${isAuthenticated ? "ml-12 lg:ml-0" : ""}`}>
            <Link href="/" className={`flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40 rounded-md ${isAuthenticated ? "lg:hidden" : ""}`} aria-label="Go to home">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center shrink-0">
                <Logo className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-on-surface">
                {siteName}
              </span>
            </Link>
            {title && (
              <motion.span
                key={title}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="hidden lg:block font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-on-surface truncate"
              >
                {title}
              </motion.span>
            )}
          </div>

          {/* Center — Search (desktop only) */}
          <div ref={searchRef} className="hidden lg:flex flex-1 max-w-xl mx-8 relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search tools..."
              className="w-full bg-surface-container-low border border-white/[0.08] rounded-full py-2.5 pl-12 pr-4 text-sm text-on-surface placeholder:text-outline-variant focus:outline-none focus:border-secondary/50 focus:ring-1 focus:ring-secondary/50 transition-all"
            />
            {searchQuery && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container-high/90 backdrop-blur-xl border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden z-50 py-2">
                {filteredItems.length > 0 ? (
                  filteredItems.map((item, i) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setSearchQuery("")}
                      className={`flex items-center gap-3 px-4 py-2.5 text-on-surface transition-colors text-sm ${
                        i === searchIndex ? "bg-white/[0.08] text-primary" : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className={`material-symbols-outlined ${i === searchIndex ? "text-primary" : "text-on-surface-variant"}`}>{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-on-surface-variant">No tools found</div>
                )}
              </div>
            )}
          </div>

          {/* Right — Desktop icons + Mobile person icon */}
          <div className="flex items-center gap-1 lg:gap-2">
            {/* Desktop: notifications + person icon + logout (auth) or Sign In (guest) */}
            <div className="hidden lg:flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/user"
                    className={`w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center transition-all active:scale-95 ${
                      pathname === "/user"
                        ? "text-primary bg-primary/10"
                        : "text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">person</span>
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface text-sm font-medium transition-all"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <Link
                  href={`/login?callbackUrl=${pathname}`}
                  className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
                >
                  Sign In
                </Link>
              )}
            </div>

            {/* Mobile: person icon + logout (auth) or Sign In (guest) */}
            {isAuthenticated ? (
              <div className="lg:hidden flex items-center gap-1">
                <Link
                  href="/user"
                  className={`p-2 rounded-xl transition-all duration-200 ${
                    pathname === "/user"
                      ? "text-primary bg-primary/10"
                      : "text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">person</span>
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="p-2 rounded-xl text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface transition-all duration-200"
                  aria-label="Log out"
                >
                  <span className="material-symbols-outlined text-[20px]">logout</span>
                </button>
              </div>
            ) : (
              <Link
                href={`/login?callbackUrl=${pathname}`}
                className="lg:hidden px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold hover:bg-primary/20 transition-all"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        {/* Page content with top padding for header */}
        <div className="pt-[60px] lg:pt-[72px] min-h-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
