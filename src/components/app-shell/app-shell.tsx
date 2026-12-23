"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";

import { EdispenLogo } from "@/components/edispen-logo";
import { NotificationBellIcon } from "@/components/notification-bell-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { logoutAction } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/user-types";
import { cn } from "@/lib/utils";

import {
  getNavigation,
  getPageTitle,
  isNavItemActive,
  type NavItem,
} from "./nav-items";

const schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "Sekolah Asrama";
const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "E-Dispen";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function SidebarLink({
  item,
  active,
  unreadCount,
  onNavigate,
  mobile = false,
}: {
  item: NavItem;
  active: boolean;
  unreadCount: number;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const showUnread = item.href === "/notifikasi" && unreadCount > 0;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
        active
          ? "bg-linear-to-r from-blue-700 via-blue-700 to-indigo-700 text-white shadow-[0_12px_28px_-20px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/30 before:absolute before:top-1/2 before:left-0 before:h-6 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-white/75"
          : mobile
            ? "text-blue-950/70 hover:bg-blue-100/75 hover:text-blue-800"
            : "text-muted-foreground hover:bg-sidebar-accent/75 hover:text-sidebar-accent-foreground",
      )}
    >
      {item.iconSrc ? (
        <Image
          src={item.iconSrc}
          alt=""
          width={32}
          height={32}
          className="size-7 shrink-0 object-contain"
          unoptimized
        />
      ) : (
        <item.icon
          className={cn(
            "size-4 shrink-0",
            active
              ? "text-white"
              : mobile
                ? "text-blue-600/85 group-hover:text-blue-800"
                : "text-blue-600/70 group-hover:text-sidebar-accent-foreground",
          )}
        />
      )}
      <span className="flex-1 truncate">{item.label}</span>
      {showUnread ? (
        <span
          className={cn(
            "flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
            active
              ? "bg-white/20 text-white ring-1 ring-white/25"
              : mobile
                ? "bg-white/80 text-blue-700 ring-1 ring-blue-200"
                : "bg-primary/10 text-primary",
          )}
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}

function SidebarContent({
  user,
  unreadCount,
  onNavigate,
  variant = "desktop",
}: {
  user: SessionUser;
  unreadCount: number;
  onNavigate?: () => void;
  variant?: "desktop" | "mobile";
}) {
  const pathname = usePathname();
  const sections = getNavigation(user.role, user.positions);
  const mobile = variant === "mobile";

  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden",
        mobile
          ? "bg-linear-to-b from-blue-100 via-blue-50 to-white text-blue-950"
          : "bg-sidebar",
      )}
    >
      {mobile ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -top-24 -right-20 size-64 rounded-full bg-blue-300/40 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 size-64 rounded-full bg-indigo-300/25 blur-3xl" />
          <div className="absolute inset-x-0 top-0 h-52 bg-linear-to-b from-white/60 to-transparent" />
        </div>
      ) : null}

      <div
        className={cn(
          "relative z-10 flex h-16 items-center gap-3",
          mobile
            ? "border-b border-sky-200/70 bg-white/45 pr-14 pl-5 backdrop-blur-md"
            : "border-b border-primary/10 bg-linear-to-r from-white via-blue-50/60 to-white px-5",
        )}
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#0b2f8f] via-[#0b1d3a] to-[#081828] p-1 shadow-sm shadow-blue-900/25 ring-1 ring-white/10">
          <EdispenLogo className="size-full" />
        </div>
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-[10px] font-semibold tracking-[0.16em] uppercase",
              mobile ? "text-blue-600/75" : "text-muted-foreground",
            )}
          >
            {schoolName}
          </p>
          <p
            className={cn(
              "truncate text-sm font-semibold",
              mobile && "text-blue-950",
            )}
          >
            {appName}
          </p>
        </div>
      </div>

      <nav className="relative z-10 flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.title}>
            <p
              className={cn(
                "flex items-center gap-2 px-3 pb-2 text-[10px] font-semibold tracking-[0.16em] uppercase",
                mobile ? "text-blue-700/65" : "text-muted-foreground/80",
              )}
            >
              <span
                className={cn(
                  "h-px w-3 rounded-full",
                  mobile ? "bg-sky-400" : "bg-primary/60",
                )}
                aria-hidden="true"
              />
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink
                    item={item}
                    active={isNavItemActive(pathname, item.href)}
                    unreadCount={unreadCount}
                    onNavigate={onNavigate}
                    mobile={mobile}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "relative z-10 p-3",
          mobile
            ? "border-t border-sky-200/70 bg-white/35 backdrop-blur-md"
            : "border-t",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl p-3",
            mobile
              ? "bg-white/75 shadow-[0_16px_32px_-28px_rgba(37,99,235,0.9)] ring-1 ring-sky-200/80"
              : "bg-linear-to-br from-primary/15 to-sidebar-accent/70 ring-1 ring-primary/15",
          )}
        >
          <Avatar>
            {user.avatarUrl ? (
              <AvatarImage
                src={user.avatarUrl}
                alt={`Foto profil ${user.fullName}`}
              />
            ) : null}
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {getInitials(user.fullName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-sm font-medium",
                mobile && "text-blue-950",
              )}
            >
              {user.fullName}
            </p>
            <p
              className={cn(
                "truncate text-xs",
                mobile ? "text-blue-600" : "text-primary",
              )}
            >
              {ROLE_LABELS[user.role]}
            </p>
          </div>
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              mobile
                ? "bg-sky-400 ring-4 ring-sky-300/25"
                : "bg-primary/80 ring-4 ring-primary/10",
            )}
          />
        </div>
        <p
          className={cn(
            "px-1 pt-3 text-[11px]",
            mobile ? "text-blue-700/60" : "text-muted-foreground",
          )}
        >
          {appName} · Dikembangkan oleh Dhika Sumarta
        </p>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  unreadCount,
  children,
}: {
  user: SessionUser;
  unreadCount: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, startLogout] = useTransition();
  const pageTitle = getPageTitle(user.role, pathname, user.positions);
  const initials = getInitials(user.fullName);
  const notificationLabel = unreadCount
    ? `Notifikasi, ${unreadCount} belum dibaca`
    : "Notifikasi";

  return (
    <div className="min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-blue-200/70 lg:block">
        <SidebarContent user={user} unreadCount={unreadCount} />
      </aside>

      <div className="lg:pl-72">
        <header className="app-shell-header sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-blue-200/70 bg-linear-to-r from-white via-blue-50/70 to-white px-4 backdrop-blur sm:gap-3 sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="default"
                size="icon"
                className="rounded-xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_10px_22px_-14px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/30 hover:from-blue-800 hover:to-indigo-800 hover:text-white lg:hidden"
                aria-label="Buka menu navigasi"
                aria-expanded={mobileOpen}
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="mobile-nav-sheet w-80 max-w-[86vw] border-r border-blue-200/70 bg-transparent p-0 shadow-2xl"
            >
              <SheetTitle className="sr-only">Navigasi utama</SheetTitle>
              <SheetDescription className="sr-only">
                Menu navigasi aplikasi sesuai peran Anda.
              </SheetDescription>
              <SidebarContent
                user={user}
                unreadCount={unreadCount}
                onNavigate={() => setMobileOpen(false)}
                variant="mobile"
              />
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1">
            <p className="hidden text-[10px] font-semibold tracking-[0.16em] text-blue-700/70 uppercase sm:block">
              {schoolName}
            </p>
            <h1 className="flex items-center gap-2 truncate text-base font-semibold text-blue-950">
              <span
                className="size-1.5 shrink-0 rounded-full bg-blue-600 ring-3 ring-blue-500/15"
                aria-hidden="true"
              />
              {pageTitle}
            </h1>
          </div>

          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative bg-blue-50/80 text-blue-800 ring-1 ring-blue-200/70 hover:bg-blue-100 hover:text-blue-900"
            aria-label={notificationLabel}
          >
            <Link href="/notifikasi">
              <NotificationBellIcon className="size-8" />
              {unreadCount > 0 ? (
                <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold text-white ring-2 ring-background">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-2 px-2">
                <Avatar size="sm">
                  {user.avatarUrl ? (
                    <AvatarImage
                      src={user.avatarUrl}
                      alt={`Foto profil ${user.fullName}`}
                    />
                  ) : null}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 truncate text-sm font-medium sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="flex flex-col gap-0.5">
                <span className="truncate text-sm font-medium">
                  {user.fullName}
                </span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  @{user.username} · {ROLE_LABELS[user.role]}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profil">
                  <UserRound />
                  Profil saya
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/ganti-password">
                  <KeyRound />
                  Ganti password
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={isLoggingOut}
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                onSelect={(event) => {
                  event.preventDefault();
                  startLogout(() => {
                    void logoutAction();
                  });
                }}
              >
                <LogOut />
                {isLoggingOut ? "Mengeluarkan..." : "Keluar"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="app-shell-main app-page-enter relative min-h-[calc(100svh-4rem)] p-4 sm:p-6 lg:p-8">
          <div className="page-ribbon-frame" aria-hidden="true">
            <span className="page-ribbon page-ribbon-top" />
            <span className="page-ribbon page-ribbon-right" />
            <span className="page-ribbon page-ribbon-bottom" />
            <span className="page-ribbon page-ribbon-left" />
            <span className="page-ribbon-knot page-ribbon-knot-tl" />
            <span className="page-ribbon-knot page-ribbon-knot-tr" />
            <span className="page-ribbon-knot page-ribbon-knot-bl" />
            <span className="page-ribbon-knot page-ribbon-knot-br" />
          </div>
          <div className="relative z-10 mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
