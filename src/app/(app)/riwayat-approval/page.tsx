import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileClock,
  MapPin,
  MinusCircle,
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

type ApprovalFilter = "ALL" | "APPROVED" | "REJECTED" | "CANCELLED";

const APPROVAL_FILTERS: Array<{ value: ApprovalFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

function parseApprovalFilter(
  value: string | string[] | undefined,
): ApprovalFilter {
  const raw = Array.isArray(value) ? value[0] : value;

  return APPROVAL_FILTERS.some((filter) => filter.value === raw)
    ? (raw as ApprovalFilter)
    : "ALL";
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
      status:
        filter === "ALL"
          ? { in: ["APPROVED", "REJECTED", "CANCELLED"] }
          : filter,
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
    APPROVAL_FILTERS.find((item) => item.value === filter)?.label ?? "Semua";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Approval"
        description="Telusuri kembali seluruh keputusan persetujuan yang pernah Anda berikan."
      >
        <Badge variant="secondary" className="gap-1.5">
          <FileClock className="size-3" />
          {approvals.length} keputusan
        </Badge>
      </PageHeader>

      <nav
        aria-label="Filter status approval"
        className="history-filter-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {APPROVAL_FILTERS.map((item) => (
          <Link
            key={item.value}
            href={
              item.value === "ALL"
                ? "/riwayat-approval"
                : `/riwayat-approval?status=${item.value}`
            }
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
                Belum ada keputusan pada filter {activeLabel}
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Coba filter status lain untuk melihat keputusan persetujuan yang
                pernah Anda berikan.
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
                <CardTitle className="text-sm">
                  Keputusan {activeLabel}
                </CardTitle>
                <CardDescription>
                  Menampilkan seluruh {approvals.length} keputusan pada filter ini.
                </CardDescription>
              </div>
              <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
                {approvals.length} keputusan
              </Badge>
            </CardHeader>
          </Card>

          {approvals.map((approval) => {
            const request = approval.request;
            const isApproved = approval.status === "APPROVED";
            const isCancelled = approval.status === "CANCELLED";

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
                      : isCancelled
                        ? "bg-linear-to-b from-orange-500"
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
                            : isCancelled
                              ? "bg-orange-500 text-white shadow-[0_8px_18px_-12px_rgba(249,115,22,0.9)] ring-orange-400/40"
                              : "bg-red-600 text-white shadow-[0_8px_18px_-12px_rgba(220,38,38,0.9)] ring-red-400/40",
                        )}
                      >
                        {isApproved ? (
                          <CheckCircle2 className="size-5" />
                        ) : isCancelled ? (
                          <MinusCircle className="size-5" />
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
                                : isCancelled
                                  ? "border-orange-300 bg-orange-100 text-orange-800"
                                  : "border-red-300 bg-red-100 text-red-800"
                            }
                          >
                            {isApproved
                              ? "Anda menyetujui"
                              : isCancelled
                                ? "Dibatalkan sistem"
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
                            <Clock3 className="size-3.5 shrink-0" />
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
                      <DeleteApprovalButton approvalId={approval.id} />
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
