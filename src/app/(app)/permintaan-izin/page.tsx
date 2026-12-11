import type { Metadata } from "next";
import { ClipboardCheck, Inbox } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequestListItem } from "@/components/permission/request-list-item";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireStaff } from "@/lib/auth/guards";
import type { SessionUser } from "@/lib/auth/user-types";
import { prisma } from "@/lib/db";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import { STAFF_POSITION_LABELS } from "@/lib/permissions/positions";
import { actionableRequestScopes } from "@/lib/permissions/status";
import { permissionRequestListSelect } from "@/lib/permissions/queries";

export const metadata: Metadata = {
  title: "Permintaan Izin",
};

function getDescription(user: SessionUser): string {
  if (user.positions.length > 0) {
    const labels = user.positions
      .map((position) => STAFF_POSITION_LABELS[position])
      .join(", ");

    return `Pengajuan yang berada pada tahap persetujuan Anda (${labels}). Persetujuan berjalan berurutan dari Pembina/Matta Pitta hingga Wakasek.`;
  }

  return "Pengajuan yang menunggu keputusan Anda sebagai Pembina/Matta Pitta pada tahap pertama persetujuan.";
}

export default async function PermissionRequestsPage() {
  const user = await requireStaff();

  await syncExpiredPermissionRequests();

  const where = {
    approvals: {
      some: {
        status: "PENDING" as const,
      },
    },
    OR: actionableRequestScopes(user),
  };

  const [requests, total] = await Promise.all([
    prisma.permissionRequest.findMany({
      where,
      orderBy: {
        createdAt: "asc",
      },
      take: 50,
      select: permissionRequestListSelect,
    }),
    prisma.permissionRequest.count({ where }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Permintaan Izin"
        description={getDescription(user)}
      >
        <Badge variant="secondary" className="gap-1.5">
          <ClipboardCheck className="size-3" />
          {total} menunggu
        </Badge>
      </PageHeader>

      {requests.length === 0 ? (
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
              <Inbox className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">
                Tidak ada permintaan yang menunggu
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Pengajuan yang menunggu keputusan Anda akan muncul di sini.
                Anda akan menerima notifikasi saat ada permintaan baru.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <Card>
            <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3 py-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_8px_18px_-12px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/25">
                <ClipboardCheck className="size-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <CardTitle className="text-sm">Antrean persetujuan</CardTitle>
                <CardDescription>
                  Diurutkan dari pengajuan paling lama. Pengajuan diproses
                  berurutan sesuai tahap persetujuan yang sedang aktif.
                </CardDescription>
              </div>
              <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                {requests.length} menunggu
              </Badge>
            </CardHeader>
          </Card>

          {requests.map((request) => (
            <RequestListItem
              key={request.id}
              request={request}
              href={`/permintaan-izin/${request.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
