import type { Metadata } from "next";
import type { Prisma } from "@/generated/prisma/client";
import Link from "next/link";
import { FilePlus2, History } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequestListItem } from "@/components/permission/request-list-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import { permissionRequestListSelect } from "@/lib/permissions/queries";
import { PENDING_STATUSES } from "@/lib/permissions/status";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Riwayat Izin",
};

type StatusFilter =
  | "ALL"
  | "AKTIF"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "EXPIRED";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "AKTIF", label: "Aktif" },
  { value: "ALL", label: "Semua" },
  { value: "PENDING", label: "Menunggu" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "CANCELLED", label: "Dibatalkan" },
  { value: "EXPIRED", label: "Kedaluwarsa" },
];

function parseStatusFilter(value: string | string[] | undefined): StatusFilter {
  const raw = Array.isArray(value) ? value[0] : value;

  return STATUS_FILTERS.some((filter) => filter.value === raw)
    ? (raw as StatusFilter)
    : "AKTIF";
}

function filterHref(value: StatusFilter): string {
  return value === "AKTIF"
    ? "/riwayat-request"
    : `/riwayat-request?status=${value}`;
}

function getStatusWhere(filter: StatusFilter): Prisma.PermissionRequestWhereInput {
  switch (filter) {
    case "ALL":
      return {};
    case "PENDING":
      return { status: { in: [...PENDING_STATUSES] } };
    case "AKTIF":
      return { status: { not: "EXPIRED" } };
    case "EXPIRED":
    case "APPROVED":
    case "REJECTED":
    case "CANCELLED":
      return { status: filter };
  }
}

export default async function RequestHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[];
    deleted?: string;
    cancelled?: string;
  }>;
}) {
  const user = await requireRole("SISWA");
  const params = await searchParams;
  const filter = parseStatusFilter(params.status);

  await syncExpiredPermissionRequests();

  const requests = await prisma.permissionRequest.findMany({
    where: {
      students: {
        some: {
          studentId: user.id,
        },
      },
      ...getStatusWhere(filter),
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 50,
    select: permissionRequestListSelect,
  });

  const activeLabel =
    STATUS_FILTERS.find((item) => item.value === filter)?.label ?? "Aktif";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Izin"
        description="Lihat seluruh pengajuan izin yang Anda buat atau ikuti beserta status persetujuannya."
      >
        <Button asChild>
          <Link href="/request-izin">
            <FilePlus2 />
            Ajukan izin
          </Link>
        </Button>
      </PageHeader>

      {params.deleted === "1" ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary shadow-xs">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/10">
            <History className="size-4" />
          </div>
          <p className="font-medium">Riwayat izin berhasil dihapus.</p>
        </div>
      ) : null}

      {params.cancelled === "1" ? (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive shadow-xs">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 ring-1 ring-destructive/10">
            <History className="size-4" />
          </div>
          <p className="font-medium">
            Pengajuan dibatalkan dan dihapus dari riwayat.
          </p>
        </div>
      ) : null}

      <nav
        aria-label="Filter status pengajuan"
        className="history-filter-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {STATUS_FILTERS.map((item) => (
          <Link
            key={item.value}
            href={filterHref(item.value)}
            aria-current={filter === item.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs",
              filter === item.value
                ? "border-blue-700 bg-linear-to-r from-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-700/20"
                : "border-blue-300/70 bg-blue-50/80 text-blue-800 hover:border-blue-400 hover:bg-blue-100",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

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
              <History className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">
                Belum ada pengajuan pada filter {activeLabel}
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Coba filter status lain atau buat pengajuan izin baru.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/request-izin">
                <FilePlus2 />
                Buat pengajuan pertama
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <Card>
            <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3 py-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_8px_18px_-12px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/25">
                <History className="size-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <CardTitle className="text-sm">Pengajuan {activeLabel}</CardTitle>
                <CardDescription>
                  Menampilkan {requests.length} pengajuan terbaru pada filter ini.
                </CardDescription>
              </div>
              <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                {requests.length} izin
              </Badge>
            </CardHeader>
          </Card>

          {requests.map((request) => (
            <RequestListItem
              key={request.id}
              request={request}
              href={`/riwayat-request/${request.id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
