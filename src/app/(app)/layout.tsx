import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell/app-shell";
import { requireAppUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireAppUser();

  await syncExpiredPermissionRequests();

  const unreadCount = await prisma.notification.count({
    where: {
      userId: user.id,
      isRead: false,
    },
  });

  return (
    <AppShell user={user} unreadCount={unreadCount}>
      {children}
    </AppShell>
  );
}
