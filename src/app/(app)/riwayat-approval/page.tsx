import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileClock,
  type LucideIcon,
  MapPin,
  UserRound,
  UsersRound,
  XCircle,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequestStatusBadge } from "@/components/permission/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireStaff } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { approvalLabelForRole } from "@/lib/permissions/config";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import {
  formatDateRange,
  formatDateTime,
  formatTimeRange,
} from "@/lib/permissions/dates";
import { permissionRequestListSelect } from "@/lib/permissions/queries";
import { cn } from "@/lib/utils";
import { DeleteApprovalButton } from "./delete-approval-button";

export const metadata: Metadata = {
  title: "Riwayat Approval",
};

type ApprovalFilter = "PENDING" | "APPROVED" | "REJECTED";

const APPROVAL_FILTERS: Array<{
  value: ApprovalFilter;
  label: string;
  icon: LucideIcon;
}> = [
  { value: "PENDING", label: "Permintaan Izin", icon: Clock },
  { value: "APPROVED", label: "Disetujui", icon: CheckCircle2 },
  { value: "REJECTED", label: "Ditolak", icon: XCircle },
];

function parseApprovalFilter(
  value: string | string[] | undefined,
): ApprovalFilter {
  const raw = Array.isArray(value) ? value[0] : value;

  return APPROVAL_FILTERS.some((filter) => filter.value === raw)
    ? (raw as ApprovalFilter)
    : "PENDING";
}

export default async function ApprovalHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const user = await requireStaff();
  const params = await searchParams;
  const filter = parseApprovalFilter(params.status);

  await syncExpiredPermissionRequests();

  const approvals = await prisma.approval.findMany({
    where: {
      approverId: user.id,
      status: filter,
    },
    orderBy: {
      actedAt: "desc",
    },
    select: {
      id: true,
      status: true,
      role: true,
      label: true,
      note: true,
      actedAt: true,
      step: true,
      request: {
        select: permissionRequestListSelect,
      },
    },
  });

  const activeLabel =
    APPROVAL_FILTERS.find((item) => item.value === filter)?.label ??
    "Permintaan Izin";
  const itemLabel = filter === "PENDING" ? "permintaan" : "keputusan";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Approval"
        description="Pantau permintaan izin yang perlu ditinjau dan lihat kembali keputusan yang sudah diberikan."
      >
        <Badge variant="secondary" className="gap-1.5">
          <FileClock className="size-3" />
          {approvals.length} {itemLabel}
        </Badge>
      </PageHeader>

      <nav
        aria-label="Filter status approval"
        className="history-filter-scroll flex gap-2 overflow-x-auto rounded-2xl border border-blue-200/70 bg-white/80 p-2 shadow-sm shadow-blue-950/5"
      >
        {APPROVAL_FILTERS.map((item) => (
          <Link
            key={item.value}
            href={`/riwayat-approval?status=${item.value}`}
            aria-current={filter === item.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
              filter === item.value
                ? "border-blue-700 bg-linear-to-r from-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-700/20"
                : "border-transparent bg-transparent text-blue-900 hover:border-blue-200 hover:bg-blue-50",
            )}
          >
            <item.icon className="size-4" aria-hidden="true" />
            {item.label}
          </Link>
        ))}
      </nav>

      {approvals.length === 0 ? (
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
              <FileClock className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">
                {filter === "PENDING"
                  ? "Tidak ada permintaan izin yang menunggu persetujuan"
                  : `Belum ada keputusan ${activeLabel.toLowerCase()}`}
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {filter === "PENDING"
                  ? "Permintaan izin yang perlu Anda tinjau akan muncul di sini."
                  : `Keputusan izin yang Anda ${filter === "APPROVED" ? "setujui" : "tolak"} akan muncul di sini.`}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <Card>
            <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-3 py-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_8px_18px_-12px_rgba(29,78,216,0.9)] ring-1 ring-blue-500/25">
                <FileClock className="size-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <CardTitle className="text-sm">{activeLabel}</CardTitle>
                <CardDescription>
                  {approvals.length} {itemLabel} pada kategori ini
                </CardDescription>
              </div>
              <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                {approvals.length} {itemLabel}
              </Badge>
            </CardHeader>
          </Card>

          {approvals.map((approval) => {
            const request = approval.request;
            const isApproved = approval.status === "APPROVED";
            const isPending = approval.status === "PENDING";

            return (
              <div
                key={approval.id}
                className="request-list-item group relative overflow-hidden rounded-xl border bg-card shadow-xs transition-all hover:border-blue-400/50 hover:bg-blue-50/40 hover:shadow-sm"
              >
                <span
                  className={cn(
                    "pointer-events-none absolute inset-y-0 left-0 w-1 to-transparent opacity-80 transition-opacity group-hover:opacity-100",
                    isApproved
                      ? "bg-linear-to-b from-emerald-500"
                      : isPending
                        ? "bg-linear-to-b from-blue-500"
                        : "bg-linear-to-b from-red-500",
                  )}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-3 p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <Link
                      href={`/permintaan-izin/${request.id}`}
                      className="flex min-w-0 flex-1 gap-3 sm:gap-4"
                    >
                      <div
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                          isApproved
                            ? "bg-emerald-600 text-white shadow-[0_8px_18px_-12px_rgba(5,150,105,0.9)] ring-emerald-400/40"
                            : isPending
                              ? "bg-blue-600 text-white shadow-[0_8px_18px_-12px_rgba(37,99,235,0.9)] ring-blue-400/40"
                              : "bg-red-600 text-white shadow-[0_8px_18px_-12px_rgba(220,38,38,0.9)] ring-red-400/40",
                        )}
                      >
                        {isApproved ? (
                          <CheckCircle2 className="size-5" />
                        ) : isPending ? (
                          <Clock className="size-5" />
                        ) : (
                          <XCircle className="size-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={
                              isApproved
                                ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                                : isPending
                                  ? "border-blue-300 bg-blue-100 text-blue-800"
                                  : "border-red-300 bg-red-100 text-red-800"
                            }
                          >
                            {isApproved
                              ? "Anda menyetujui"
                              : isPending
                                ? "Menunggu keputusan"
                                : "Anda menolak"}
                          </Badge>
                          <RequestStatusBadge
                            status={request.status}
                            pendingMentorLabel={request.approvals[0]?.label}
                          />
                          <Badge variant="outline">
                            {approval.label || approvalLabelForRole(approval.role)}
                          </Badge>
                          {approval.actedAt ? (
                            <span className="text-xs text-muted-foreground">
                              {formatDateTime(approval.actedAt)}
                            </span>
                          ) : null}
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-[10px] font-medium tracking-wide text-muted-foreground/80 uppercase">
                            Tujuan pengajuan
                          </p>
                          <p className="text-base font-semibold tracking-tight text-balance">
                            {request.purpose}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-lg border border-blue-200/60 bg-blue-50/60 px-3 py-2 text-xs text-blue-800/80">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-3.5 shrink-0" />
                            {formatDateRange(request.startDate, request.endDate)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="size-3.5 shrink-0" />
                            {formatTimeRange(
                              request.startTime,
                              request.endTime,
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5 shrink-0" />
                            {request.place}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <UsersRound className="size-3.5 shrink-0" />
                            {request.students.length} siswa
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <UserRound className="size-3.5 shrink-0" />
                            Pengaju: {request.requester.fullName}
                          </span>
                        </div>

                        {approval.note ? (
                          <p className="rounded-lg border border-border/60 bg-muted/60 px-2.5 py-2 text-xs leading-relaxed">
                            Catatan: {approval.note}
                          </p>
                        ) : null}
                      </div>
                    </Link>

                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                      {!isPending ? (
                        <DeleteApprovalButton approvalId={approval.id} />
                      ) : null}
                      <Link
                        href={`/permintaan-izin/${request.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary"
                      >
                        Lihat detail
                        <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
                          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

