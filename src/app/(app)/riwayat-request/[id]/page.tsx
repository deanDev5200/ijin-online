import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequestDetail } from "@/components/permission/request-detail";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/guards";
import { STAFF_ROLES } from "@/lib/auth/roles";
import { approvalLabelForRole } from "@/lib/permissions/config";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import {
  getDispensationPhase,
  getSchoolDateTime,
} from "@/lib/permissions/dispensation";
import { getCurrentTime } from "@/lib/permissions/time";
import { findPermissionRequestDetail } from "@/lib/permissions/queries";
import {
  getCurrentApproval,
  isPendingStatus,
} from "@/lib/permissions/status";

import { CancelRequestCard } from "./cancel-request-card";
import { DeleteRequestCard } from "./delete-request-card";
import { StudentDispensationActions } from "./student-dispensation-actions";

export const metadata: Metadata = {
  title: "Detail Izin",
};

export default async function StudentRequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const user = await requireRole("SISWA", ...STAFF_ROLES);
  const { id } = await params;
  const query = await searchParams;

  await syncExpiredPermissionRequests();

  const request = await findPermissionRequestDetail(id);

  if (!request) {
    notFound();
  }

  const isIncluded =
    request.requesterId === user.id ||
    request.students.some((item) => item.student.id === user.id);

  if (!isIncluded) {
    notFound();
  }

  const canCancel =
    request.requesterId === user.id && isPendingStatus(request.status);
  const canDelete =
    request.requesterId === user.id && !isPendingStatus(request.status);
  const canDownloadForm =
    request.requesterId === user.id &&
    request.status === "APPROVED" &&
    request.approvals.every((approval) => approval.status === "APPROVED");
  const studentEntry = request.students.find(
    (item) => item.student.id === user.id,
  );
  const canManageDispensation =
    user.role === "SISWA" &&
    request.status === "APPROVED" &&
    Boolean(studentEntry) &&
    !studentEntry?.endedAt &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(request.startTime) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(request.endTime);
  const now = canManageDispensation ? getCurrentTime() : null;
  const start = canManageDispensation
    ? getSchoolDateTime(request.startDate, request.startTime)
    : null;
  const end = canManageDispensation
    ? getSchoolDateTime(request.endDate, request.endTime)
    : null;
  const phase =
    now && start && end ? getDispensationPhase(start, end, now) : null;

  const currentApproval = getCurrentApproval(request);
  const approverLabel = currentApproval
    ? currentApproval.label || approvalLabelForRole(currentApproval.role)
    : "penyetuju izin";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Izin"
        description="Pantau status persetujuan dan informasi lengkap pengajuan izin."
      >
        {canDownloadForm ? (
          <Button asChild>
            <a href={`/riwayat-request/${request.id}/formulir`}>
              <Download />
              Unduh formulir PNG
            </a>
          </Button>
        ) : null}
        <Button variant="outline" asChild>
          <Link href="/riwayat-request">
            <ArrowLeft />
            Kembali ke riwayat
          </Link>
        </Button>
      </PageHeader>

      {query.created === "1" ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary shadow-xs">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/10">
            <CheckCircle2 className="size-4" />
          </div>
          <div>
            <p className="font-medium">Pengajuan berhasil dikirim</p>
            <p className="text-primary/80">
              Pengajuan Anda menunggu keputusan dari {approverLabel}.
            </p>
          </div>
        </div>
      ) : null}

      {query.updated === "1" ? (
        <div className="flex items-start gap-3 rounded-xl border bg-muted/60 px-4 py-3 text-sm shadow-xs">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-muted-foreground ring-1 ring-foreground/10">
            <CheckCircle2 className="size-4" />
          </div>
          <p className="font-medium text-muted-foreground">
            Pengajuan izin berhasil dibatalkan.
          </p>
        </div>
      ) : null}

      <RequestDetail request={request}>
        {canManageDispensation && phase ? (
          <StudentDispensationActions
            requestId={request.id}
            endDate={request.endDate.toISOString().slice(0, 10)}
            endTime={request.endTime}
            canEnd={phase === "active"}
            canExtend={phase !== "done"}
          />
        ) : null}
        {canCancel ? <CancelRequestCard requestId={request.id} /> : null}
        {canDelete ? <DeleteRequestCard requestId={request.id} /> : null}
      </RequestDetail>
    </div>
  );
}
