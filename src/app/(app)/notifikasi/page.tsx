import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  Trash2,
  XCircle,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { NotificationBellIcon } from "@/components/notification-bell-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAppUser } from "@/lib/auth/guards";
import { isStaffRole, type AppRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import { cn } from "@/lib/utils";

import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
} from "./actions";

export const metadata: Metadata = {
  title: "Notifikasi",
};

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function getNotificationHref(
  role: AppRole,
  requestId: string | null,
): string | null {
  if (!requestId) {
    return null;
  }

  if (role === "SISWA") {
    return `/riwayat-request/${requestId}`;
  }

  if (isStaffRole(role)) {
    return `/permintaan-izin/${requestId}`;
  }

  return null;
}

function getNotificationVisual(title: string, message: string) {
  const text = `${title} ${message}`.toLowerCase();

  if (text.includes("ditolak")) {
    return {
      Icon: XCircle,
      wrap: "bg-red-100 text-red-600 ring-1 ring-red-200",
      unreadWrap:
        "bg-red-600 text-white shadow-[0_8px_18px_-12px_rgba(220,38,38,0.9)] ring-1 ring-red-400/40",
    };
  }

  if (text.includes("disetujui")) {
    return {
      Icon: CheckCircle2,
      wrap: "bg-emerald-100 text-emerald-600 ring-1 ring-emerald-200",
      unreadWrap:
        "bg-emerald-600 text-white shadow-[0_8px_18px_-12px_rgba(5,150,105,0.9)] ring-1 ring-emerald-400/40",
    };
  }

  if (text.includes("dibatalkan") || text.includes("kedaluwarsa")) {
    return {
      Icon: Info,
      wrap: "bg-orange-100 text-orange-600 ring-1 ring-orange-200",
      unreadWrap:
        "bg-orange-500 text-white shadow-[0_8px_18px_-12px_rgba(249,115,22,0.9)] ring-1 ring-orange-400/40",
    };
  }

  if (
    text.includes("menunggu") ||
    text.includes("dipilih sebagai") ||
    text.includes("terkirim")
  ) {
    return {
      Icon: Clock,
      wrap: "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
      unreadWrap:
        "bg-amber-500 text-white shadow-[0_8px_18px_-12px_rgba(245,158,11,0.9)] ring-1 ring-amber-400/40",
    };
  }

  return {
    Icon: Bell,
    wrap: "bg-blue-50 text-blue-500 ring-1 ring-blue-200/70",
    unreadWrap:
      "bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_8px_18px_-12px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/25",
  };
}

export default async function NotificationsPage() {
  const user = await requireAppUser();

  await syncExpiredPermissionRequests();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      message: true,
      isRead: true,
      requestId: true,
      createdAt: true,
    },
  });

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifikasi"
        description="Pemberitahuan terbaru tentang pengajuan izin dan aktivitas akun Anda."
      >
        {unreadCount > 0 ? (
          <form action={markAllNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              <CheckCheck />
              Tandai semua dibaca
            </Button>
          </form>
        ) : null}
        {unreadCount > 0 ? (
          <Badge variant="secondary" className="gap-1.5">
            <NotificationBellIcon className="size-4 object-contain" />
            {unreadCount} belum dibaca
          </Badge>
        ) : null}
      </PageHeader>

      {notifications.length === 0 ? (
        <Card className="bg-linear-to-b from-primary/[0.04] to-card">
          <CardContent className="relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-16 text-center">
            <div
              className="pointer-events-none absolute -top-10 left-1/2 size-36 -translate-x-1/2 rounded-full border border-primary/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-4 left-1/2 size-24 -translate-x-1/2 rounded-full bg-primary/[0.06]"
              aria-hidden="true"
            />
            <div className="relative flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_12px_24px_-14px_rgba(29,78,216,0.9)] ring-8 ring-blue-500/10">
              <BellOff className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">Belum ada notifikasi</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Pemberitahuan tentang pengajuan izin Anda akan muncul di sini.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3 space-y-0">
            <div className="flex size-10 shrink-0 items-center justify-center">
              <NotificationBellIcon className="size-10 object-contain" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <CardTitle className="text-base">Kotak masuk</CardTitle>
              <CardDescription>
                Menampilkan {notifications.length} notifikasi terbaru.
              </CardDescription>
            </div>
            {unreadCount > 0 ? (
              <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">
                {unreadCount} baru
              </Badge>
            ) : null}
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y">
              {notifications.map((notification) => {
                const href = getNotificationHref(
                  user.role,
                  notification.requestId,
                );
                const visual = getNotificationVisual(
                  notification.title,
                  notification.message,
                );
                const Icon = visual.Icon;

                return (
                  <li
                    key={notification.id}
                    className={cn(
                      "flex gap-3 px-4 py-4 transition-colors hover:bg-blue-50/60 sm:px-6",
                      !notification.isRead && "bg-blue-50/70",
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center",
                        Icon !== Bell && "rounded-xl",
                        Icon === Bell
                          ? "bg-transparent"
                          : notification.isRead
                            ? visual.wrap
                            : visual.unreadWrap,
                      )}
                    >
                      {Icon === Bell ? (
                        <NotificationBellIcon className="size-8 object-contain" />
                      ) : (
                        <Icon className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">
                          {notification.title}
                        </p>
                        {!notification.isRead ? (
                          <Badge variant="secondary" className="text-[10px]">
                            Baru
                          </Badge>
                        ) : null}
                        {!notification.isRead ? (
                          <span
                            className="size-1.5 rounded-full bg-primary ring-4 ring-primary/10"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {notification.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-blue-200/60 bg-blue-50/60 px-2.5 py-1.5">
                        <p className="text-xs text-muted-foreground/80">
                          {dateFormatter.format(notification.createdAt)}
                        </p>
                        {href ? (
                          <Link
                            href={href}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            Buka pengajuan
                            <ArrowRight className="size-3" />
                          </Link>
                        ) : null}
                        <form
                          action={deleteNotificationAction}
                          className="ml-auto"
                        >
                          <input
                            type="hidden"
                            name="notificationId"
                            value={notification.id}
                          />
                          <button
                            type="submit"
                            aria-label="Hapus notifikasi ini"
                            title="Hapus notifikasi"
                            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </form>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

