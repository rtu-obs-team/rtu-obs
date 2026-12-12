"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarX,
  CheckSquare,
  ClipboardEdit,
  FileSpreadsheet,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RoleBadge } from "@/components/ui/Badge";
import { siteConfig } from "@/lib/config";
import type { SessionUser } from "@/lib/auth";

export type NavIconName =
  | "dashboard"
  | "transcript"
  | "calendar"
  | "absence"
  | "enroll"
  | "courses"
  | "grades"
  | "approval"
  | "reports"
  | "academic"
  | "users";

const ICON_MAP: Record<NavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  transcript: FileSpreadsheet,
  calendar: Calendar,
  absence: CalendarX,
  enroll: PlusCircle,
  courses: BookOpen,
  grades: ClipboardEdit,
  approval: CheckSquare,
  reports: BarChart3,
  academic: GraduationCap,
  users: Users,
};

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconName;
  badge?: number;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export function AppShell({
  user,
  homeHref,
  navSections,
  children,
}: {
  user: SessionUser;
  homeHref: string;
  navSections: NavSection[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isActiveLink(href: string) {
    if (href === "/ogrenci" || href === "/akademisyen" || href === "/yonetici") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return navSections;

    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            item.label.toLocaleLowerCase("tr-TR").includes(q) ||
            section.title.toLocaleLowerCase("tr-TR").includes(q)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [navSections, searchQuery]);

  const userIdentifier = user.refId ? String(user.refId) : user.username;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0D1B2E] text-slate-100">
      {/* Üst dairesel amblem ve çerçeveli sistem etiketi */}
      <div className="relative flex flex-col items-center border-b border-white/10 px-5 pt-6 pb-5">
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Menüyü kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <Logo variant="light" size="md" />

        <div className="mt-3.5 w-full rounded-lg border border-white/20 bg-[#13294B]/70 px-3 py-1.5 text-center">
          <span className="text-xs font-bold tracking-wide text-white">
            {siteConfig.systemName}
          </span>
        </div>

        {/* Çalışan Menüde Ara kutusu */}
        <div className="relative mt-3.5 w-full">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Menüde Ara..."
            aria-label="Menüde Ara"
            className="w-full rounded-lg border border-white/15 bg-[#081529] py-2 pr-3 pl-8.5 text-xs text-white placeholder:text-slate-400 outline-none transition focus:border-[#C8102E] focus:ring-1 focus:ring-[#C8102E]"
          />
        </div>
      </div>

      {/* Kategorize edilmiş menü (Güvenli Çıkış kaldırıldı; çıkış yalnızca Topbar'dan yapılır) */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-4" aria-label="Ana menü">
        {filteredSections.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-slate-400">
            Eşleşen menü öğesi bulunamadı.
          </p>
        ) : (
          filteredSections.map((section) => (
            <div key={section.title}>
              <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  const active = isActiveLink(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center gap-3 rounded-lg border-l-[3px] px-3 py-2.5 text-xs font-semibold transition-all ${
                        active
                          ? "border-[#C8102E] bg-[#13294B] text-white shadow-xs"
                          : "border-transparent text-slate-300 hover:bg-white/6 hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-[#C8102E]"
                            : "text-slate-400 group-hover:text-white"
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span className="ml-auto shrink-0 rounded-full bg-[#C8102E] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </nav>

      {/* Alt bilgi */}
      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
        <p className="font-semibold text-slate-200">{siteConfig.shortName}</p>
        <p className="mt-0.5 text-[10px] text-slate-400">
          {siteConfig.academicYear} {siteConfig.term} Dönemi
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F5F8] dark:bg-[#081221]">
      {/* Desktop Sidebar */}
      {desktopSidebarOpen && (
        <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Tam genişlikte koyu lacivert Topbar + altında 2px Pusula Kırmızısı çizgi */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-2 border-[#C8102E] bg-[#0B1F3A] px-4 text-white shadow-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobil menü butonu */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/15 lg:hidden"
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Masaüstü sidebar aç/kapa butonu */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              className="hidden h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/15 lg:inline-flex"
              aria-label={desktopSidebarOpen ? "Sol menüyü gizle" : "Sol menüyü göster"}
              title={desktopSidebarOpen ? "Menüyü Gizle" : "Menüyü Göster"}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2.5">
              <span className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                {siteConfig.universityName}
              </span>
              <span className="hidden rounded-full border border-white/20 bg-[#13294B] px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 sm:inline-flex">
                {siteConfig.academicYear} {siteConfig.term} Dönemi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle variant="topbar" />

            <Link
              href={homeHref}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
              title="Ana Sayfa"
              aria-label="Ana Sayfa"
            >
              <Home className="h-4 w-4" />
            </Link>

            <div className="hidden items-center gap-2.5 rounded-lg border border-white/15 bg-[#13294B] px-3 py-1.5 md:flex">
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-white">
                  <span className="font-mono text-slate-300">{userIdentifier}</span>
                  {" — "}
                  {user.displayName}
                </p>
              </div>
              <RoleBadge rol={user.rol} dark />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#C8102E] px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#A60D26] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {loggingOut ? "Çıkış..." : "Çıkış Yap"}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
