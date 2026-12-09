"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Activity,
  Receipt,
  Clock,
  Users,
  Package,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  RefreshCw,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { BrandMark } from "@/components/ui/Primitives";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { ROLE_META, canAccessSection, type AppRole } from "@/lib/permissions";
import { cn } from "@/lib/cn";

export interface ShellUser {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
  specialty?: string | null;
}

interface SidebarCounts {
  queue: number;
  cashier: number;
  overdueCredits: number;
  lowStock: number;
}

const NAV_ITEMS = [
  {
    key: "dashboard",
    href: "/",
    label: "Vision 360°",
    icon: LayoutDashboard,
    group: "Pilotage",
  },
  {
    key: "accueil",
    href: "/accueil",
    label: "Accueil & Carnets",
    icon: ClipboardCheck,
    group: "Parcours Clinique",
  },
  {
    key: "consultations",
    href: "/consultations",
    label: "Machine & Spécialiste",
    icon: Activity,
    group: "Parcours Clinique",
    badgeKey: "queue" as const,
  },
  {
    key: "caisse",
    href: "/caisse",
    label: "Caisse & Facturation",
    icon: Receipt,
    group: "Parcours Clinique",
    badgeKey: "cashier" as const,
  },
  {
    key: "creances",
    href: "/creances",
    label: "Paiements différés",
    icon: Clock,
    group: "Finances & Suivi",
    badgeKey: "overdueCredits" as const,
    badgeTone: "danger" as const,
  },
  {
    key: "patients",
    href: "/patients",
    label: "Dossiers Patients",
    icon: Users,
    group: "Finances & Suivi",
  },
  {
    key: "stocks",
    href: "/stocks",
    label: "Stocks Shineway",
    icon: Package,
    group: "Logistique",
    badgeKey: "lowStock" as const,
    badgeTone: "warning" as const,
  },
  {
    key: "parametres",
    href: "/parametres",
    label: "Administration",
    icon: Settings,
    group: "Logistique",
  },
];

const DEMO_ROLES: AppRole[] = [
  "ADMIN",
  "RECEPTION",
  "SPECIALIST",
  "CASHIER",
  "STOCK_MANAGER",
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<AppRole | null>(null);
  const [counts, setCounts] = useState<SidebarCounts>({
    queue: 0,
    cashier: 0,
    overdueCredits: 0,
    lowStock: 0,
  });

  const loadCounts = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.sidebarCounts) setCounts(data.sidebarCounts);
      }
    } catch {
      // Silencieux en cas de déconnexion réseau transitoire
    }
  }, []);

  useEffect(() => {
    loadCounts();
    const interval = setInterval(loadCounts, 30000);
    return () => clearInterval(interval);
  }, [loadCounts, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleDemoSwitch = async (role: AppRole) => {
    if (role === user.role) return;
    setSwitchingRole(role);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(data.redirectTo || "/");
        router.refresh();
      }
    } finally {
      setSwitchingRole(null);
    }
  };

  const visibleItems = NAV_ITEMS.filter((item) =>
    canAccessSection(user.role, item.key)
  );
  const groups = Array.from(new Set(visibleItems.map((i) => i.group)));

  const roleMeta = ROLE_META[user.role];

  const renderNav = () => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 border-b border-[#e5ede9]">
        <Link href="/" className="flex items-center gap-3 group">
          <BrandMark size={36} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-extrabold tracking-[-0.02em] text-[#0b1815]">
                Grace Health
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#e8f5ef] text-[#0b4f3a]">
                360°
              </span>
            </div>
            <p className="text-[11px] text-[#647a73] truncate">
              Douala · Partenaire Shineway
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7e938c]">
              {group}
            </p>
            <div className="space-y-0.5">
              {visibleItems
                .filter((i) => i.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const badgeCount = item.badgeKey ? counts[item.badgeKey] : 0;

                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150",
                        active
                          ? "bg-[#0b4f3a] text-white shadow-sm shadow-emerald-950/15"
                          : "text-[#394f49] hover:bg-[#eff4f2] hover:text-[#0b1815]"
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={cn(
                            "w-[17px] h-[17px] shrink-0",
                            active ? "text-emerald-200" : "text-[#5f7770]"
                          )}
                          strokeWidth={1.85}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className={cn(
                            "ml-2 px-1.5 py-0.5 min-w-[20px] text-center rounded-md text-[11px] font-mono font-bold",
                            active
                              ? "bg-white/20 text-white"
                              : item.badgeTone === "danger"
                                ? "bg-rose-100 text-rose-700"
                                : item.badgeTone === "warning"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-[#e5f3ec] text-[#0b4f3a]"
                          )}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bascule rapide mode démo */}
      <div className="px-3.5 py-3 border-t border-[#e5ede9] bg-[#f8faf9]">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6c807a] flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-[#0f6b4e]" />
            Bascule Poste Démo
          </span>
          {switchingRole && (
            <RefreshCw className="w-3 h-3 text-[#0f6b4e] animate-spin" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-1">
          {DEMO_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleDemoSwitch(r)}
              disabled={switchingRole !== null}
              className={cn(
                "px-2 py-1.5 rounded-lg text-[11px] font-medium text-left truncate border transition-colors cursor-pointer",
                r === user.role
                  ? "bg-[#0b4f3a] text-white border-[#0b4f3a]"
                  : "bg-white text-[#435752] border-[#dde6e2] hover:border-[#0f6b4e]/40 hover:text-[#0b1815]"
              )}
            >
              {ROLE_META[r].shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Profil utilisateur */}
      <div className="p-3.5 border-t border-[#e5ede9] bg-white">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0b1815] truncate">
              {user.fullName}
            </p>
            <p className="text-[11px] text-[#647a73] truncate">
              {roleMeta.label}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Se déconnecter"
            className="p-2 rounded-lg text-[#647a73] hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f7f6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[272px] lg:fixed lg:inset-y-0 bg-white border-r border-[#e2e9e6] z-30 no-print">
        {renderNav()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#0b1815]/50 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-[280px] h-full bg-white border-r border-[#e2e9e6] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#647a73] hover:bg-[#eff3f1]"
            >
              <X className="w-4 h-4" />
            </button>
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-[272px] min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur-md border-b border-[#e2e9e6] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#dce5e1] text-[#334842] hover:bg-[#eff3f1]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-3 w-full sm:w-[340px] md:w-[400px] h-10 px-3.5 rounded-xl bg-[#f4f7f6] hover:bg-[#ecf1ef] border border-[#dfe7e4] text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-xs text-[#647a73] truncate">
                <Search className="w-4 h-4 text-[#0f6b4e] shrink-0" />
                <span className="truncate">
                  Rechercher patient, carnet, facture ou Shineway...
                </span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#5b716a] bg-white border border-[#d6e0dc] rounded">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#eff6f2] border border-[#cfe5da]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-[#0b4f3a]">
                Centre ouvert · Douala
              </span>
            </div>
            <Link
              href="/accueil"
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0b4f3a] hover:bg-[#093e2e] text-white text-xs font-semibold transition-colors",
                !canAccessSection(user.role, "accueil") && "hidden sm:hidden"
              )}
            >
              <span>Nouvelle arrivée</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1520px] w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
