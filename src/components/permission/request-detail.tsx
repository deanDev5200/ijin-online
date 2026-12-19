import type { ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  MapPin,
  Phone,
  UsersRound,
  XCircle,
} from "lucide-react";

import { EdispenLogo } from "@/components/edispen-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RequestStatusBadge } from "@/components/permission/status-badge";
import {
  APPROVAL_ROLE_LABELS,
  fieldLabel,
  getPermissionTypeConfig,
  hasField,
  isApprovalRole,
  MENTOR_ROLE_LABELS,
  type PermissionField,
} from "@/lib/permissions/config";
import {
  formatDateOnly,
  formatDateRange,
  formatTimeRange,
} from "@/lib/permissions/dates";
import { parseDepositItems } from "@/lib/permissions/deposit-items";
import {
  APPROVAL_STATUS_LABELS,
  getCurrentApproval,
  isPendingStatus,
  userMatchesApproval,
  type ApprovalUser,
} from "@/lib/permissions/status";
import type { PermissionRequestDetail } from "@/lib/permissions/queries";

function formatIssuedDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-700 sm:text-sm">
      <span className="h-4 w-1 rounded-full bg-blue-600" aria-hidden="true" />
      {children}
    </h2>
  );
}

function DetailCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3">
      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:text-[11px]">
        {icon}
        {label}
      </p>
      <p className="break-words text-sm font-semibold leading-relaxed text-slate-800">
        {value}
      </p>
    </div>
  );
}

function getApprovalTone(status: string) {
  switch (status) {
    case "APPROVED":
      return {
        container: "border-emerald-200 bg-emerald-50/80",
        icon: "text-emerald-600",
        label: "text-emerald-700",
      };
    case "REJECTED":
      return {
        container: "border-rose-200 bg-rose-50/80",
        icon: "text-rose-600",
        label: "text-rose-700",
      };
    case "PENDING":
      return {
        container: "border-amber-200 bg-amber-50/80",
        icon: "text-amber-600",
        label: "text-amber-700",
      };
    default:
      return {
        container: "border-slate-200 bg-slate-50",
        icon: "text-slate-500",
        label: "text-slate-600",
      };
  }
}

export function RequestDetail({
  request,
  viewer,
  toolbar,
  children,
}: {
  request: PermissionRequestDetail;
  viewer?: ApprovalUser;
  toolbar?: ReactNode;
  children?: ReactNode;
}) {
  const config = getPermissionTypeConfig(request.type);
  const currentApproval = getCurrentApproval(request);
  const schoolName =
    process.env.NEXT_PUBLIC_SCHOOL_NAME?.trim() || "Sekolah Asrama";
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "E-Dispen";
  const usesSplitTimes =
    hasField(config, "departureTime") || hasField(config, "returnTime");
  const depositItems = parseDepositItems(request.depositItems);

  const detailFieldCandidates: {
    field: PermissionField;
    value: string | null;
  }[] = [
    { field: "purpose", value: request.purpose },
    { field: "place", value: request.place },
    { field: "visitorName", value: request.visitorName },
    { field: "phoneUse", value: request.phoneUse },
    { field: "additionalNotes", value: request.additionalNotes },
  ];
  const detailFields = detailFieldCandidates.filter(
    ({ field, value }) =>
      hasField(config, field) && Boolean(value?.trim()),
  );

  const primaryDetails: { label: string; value: string; icon?: ReactNode }[] =
    [];

  const purpose = detailFields.find(({ field }) => field === "purpose");
  if (purpose?.value) {
    primaryDetails.push({
      label: fieldLabel(config, "purpose"),
      value: purpose.value,
      icon: <FileText className="size-3.5" />,
    });
  }

  if (hasField(config, "startDate")) {
    primaryDetails.push({
      label: fieldLabel(config, "startDate"),
      value: formatDateRange(request.startDate, request.endDate),
      icon: <CalendarDays className="size-3.5" />,
    });
  }

  if (usesSplitTimes) {
    if (hasField(config, "departureTime")) {
      primaryDetails.push({
        label: fieldLabel(config, "departureTime"),
        value: request.startTime,
        icon: <Clock className="size-3.5" />,
      });
    }
    if (hasField(config, "returnTime")) {
      primaryDetails.push({
        label: fieldLabel(config, "returnTime"),
        value: request.endTime,
        icon: <Clock className="size-3.5" />,
      });
    }
  } else if (hasField(config, "time")) {
    primaryDetails.push({
      label: fieldLabel(config, "time"),
      value: formatTimeRange(request.startTime, request.endTime),
      icon: <Clock className="size-3.5" />,
    });
  }

  const place = detailFields.find(({ field }) => field === "place");
  if (place?.value) {
    primaryDetails.push({
      label: fieldLabel(config, "place"),
      value: place.value,
      icon: <MapPin className="size-3.5" />,
    });
  }

  for (const detail of detailFields) {
    if (
      detail.field === "purpose" ||
      detail.field === "place" ||
      !detail.value
    ) {
      continue;
    }

    primaryDetails.push({
      label: fieldLabel(config, detail.field),
      value: detail.value,
      icon:
        detail.field === "phoneUse" ? (
          <Phone className="size-3.5" />
        ) : (
          <FileText className="size-3.5" />
        ),
    });
  }

  if (request.mentor) {
    primaryDetails.push({
      label: MENTOR_ROLE_LABELS[config.mentorRole],
      value: request.mentor.fullName,
      icon: <UsersRound className="size-3.5" />,
    });
  }

  return (
    <div className="space-y-5">
      {toolbar ? (
        <div className="flex flex-wrap-reverse items-center justify-end gap-2">
          {toolbar}
        </div>
      ) : null}

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:rounded-3xl">
        <header className="bg-gradient-to-br from-[#102b60] via-[#183d7b] to-[#1d4d8c] px-5 py-5 text-white sm:px-8 sm:py-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 p-2 ring-1 ring-white/15 sm:size-14 sm:p-2.5">
                <EdispenLogo
                  variant="mark"
                  className="size-full"
                  priority
                />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-blue-100 sm:text-[10px]">
                  Formulir {appName}
                </p>
                <h1 className="mt-1 text-sm font-extrabold uppercase leading-snug tracking-wide sm:text-lg">
                  {schoolName}
                </h1>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-blue-100 sm:text-sm">
                  Form {request.type.name}
                </p>
                <p className="mt-2 text-[10px] text-blue-100/85 sm:text-xs">
                  Diterbitkan {formatIssuedDate(request.createdAt)}
                </p>
              </div>
            </div>
            <RequestStatusBadge
              status={request.status}
              className={
                request.status === "APPROVED"
                  ? "shrink-0 border-emerald-200 bg-emerald-100 text-emerald-800"
                  : "shrink-0 border-white/25 bg-white/10 text-white dark:text-white"
              }
            />
          </div>
        </header>

        <div className="space-y-7 px-4 py-6 sm:space-y-8 sm:px-8 sm:py-8">
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
            Berikut adalah rincian pengajuan izin dan alur persetujuan yang
            tercatat pada sistem.
          </p>

          <section>
            <SectionHeading>Data Siswa</SectionHeading>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                  <thead className="bg-blue-50/80 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600">
                    <tr>
                      <th className="w-14 px-4 py-3">No.</th>
                      <th className="px-4 py-3">Nama Siswa</th>
                      <th className="w-36 px-4 py-3">NIS</th>
                      <th className="w-32 px-4 py-3">Kelas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {request.students.map((entry, index) => (
                      <tr key={entry.student.id} className="bg-white">
                        <td className="px-4 py-3.5 font-medium text-slate-500">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800">
                            {entry.student.fullName}
                          </p>
                          {entry.endedAt ? (
                            <p className="mt-0.5 text-[10px] text-slate-500">
                              Dispensasi diakhiri{" "}
                              {formatDateOnly(entry.endedAt)}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {entry.student.studentProfile?.nis || "â€”"}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {entry.student.studentProfile?.kelas || "â€”"}
                        </td>
                      </tr>
                    ))}
                    {request.students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          Data siswa tidak tersedia.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {primaryDetails.length > 0 ? (
            <section>
              <SectionHeading>Rincian Izin</SectionHeading>
              <div className="grid gap-3 sm:grid-cols-2">
                {primaryDetails.map((detail, index) => (
                  <DetailCard
                    key={`${detail.label}-${index}`}
                    label={detail.label}
                    value={detail.value}
                    icon={detail.icon}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {hasField(config, "depositItems") ? (
            <section>
              <SectionHeading>
                {fieldLabel(config, "depositItems")}
              </SectionHeading>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[360px] border-collapse text-left text-xs">
                    <thead className="bg-blue-50/80 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-600">
                      <tr>
                        <th className="w-14 px-4 py-3">No.</th>
                        <th className="px-4 py-3">Nama Barang</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {depositItems.map((item, index) => (
                        <tr key={`${item.name}-${index}`}>
                          <td className="px-4 py-3 font-medium text-slate-500">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-800">
                            <span className="font-semibold">{item.name}</span>
                            {item.quantity || item.unit ? (
                              <span className="ml-2 text-slate-600">
                                {[item.quantity, item.unit]
                                  .filter(Boolean)
                                  .join(" ")}
                              </span>
                            ) : null}
                            {item.note ? (
                              <p className="mt-1 text-[11px] text-slate-500">
                                {item.note}
                              </p>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                      {depositItems.length === 0 ? (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-4 py-5 text-center text-slate-500"
                          >
                            Tidak ada barang yang dicatat.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : null}

          <section>
            <SectionHeading>Persetujuan</SectionHeading>
            <div className="grid gap-3 sm:grid-cols-2">
              {request.approvals.map((approval) => {
                const displayStatus =
                  request.status === "CANCELLED" &&
                  approval.status === "PENDING"
                    ? "CANCELLED"
                    : approval.status;
                const tone = getApprovalTone(displayStatus);
                const isCurrent =
                  currentApproval?.id === approval.id &&
                  isPendingStatus(request.status);
                const isViewerApprover =
                  viewer !== undefined &&
                  approval.status === "PENDING" &&
                  userMatchesApproval(viewer, approval);
                const approvalLabel = approval.label?.trim()
                  ? approval.label
                  : approval.approverId === request.mentorId
                    ? MENTOR_ROLE_LABELS[config.mentorRole]
                    : isApprovalRole(approval.role)
                      ? APPROVAL_ROLE_LABELS[approval.role]
                      : "Penyetuju izin";
                const StatusIcon =
                  displayStatus === "APPROVED"
                    ? CheckCircle2
                    : displayStatus === "REJECTED"
                      ? XCircle
                      : displayStatus === "PENDING"
                        ? Clock
                        : Circle;

                return (
                  <div
                    key={approval.id}
                    className={`rounded-xl border px-4 py-4 ${tone.container}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <StatusIcon
                        className={`mt-0.5 size-4 shrink-0 ${tone.icon}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <p
                            className={`text-[9px] font-extrabold uppercase tracking-[0.13em] ${tone.label}`}
                          >
                            {APPROVAL_STATUS_LABELS[displayStatus]}
                          </p>
                          {isViewerApprover && isCurrent ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
                              Menunggu Anda
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                          {approvalLabel}
                        </p>
                        <p className="mt-1 break-words text-sm font-bold text-slate-800">
                          {approval.approver?.fullName ??
                            (displayStatus === "PENDING"
                              ? "Menunggu penyetuju"
                              : "â€”")}
                        </p>
                        {approval.approver?.staffProfile?.nip ? (
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            NIP. {approval.approver.staffProfile.nip}
                          </p>
                        ) : null}
                        {approval.actedAt ? (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {formatIssuedDate(approval.actedAt)}
                          </p>
                        ) : null}
                        {approval.note ? (
                          <p className="mt-2 border-t border-slate-200/80 pt-2 text-xs leading-relaxed text-slate-600">
                            {approval.note}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
              {request.approvals.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500 sm:col-span-2">
                  Belum ada tahapan persetujuan yang tercatat.
                </p>
              ) : null}
            </div>
          </section>

          {request.rejectionReason ? (
            <Alert variant="destructive">
              <AlertTitle>Alasan penolakan</AlertTitle>
              <AlertDescription>{request.rejectionReason}</AlertDescription>
            </Alert>
          ) : null}

          {config.formGuide ? (
            <Alert>
              <AlertTitle>Petunjuk formulir</AlertTitle>
              <AlertDescription>{config.formGuide}</AlertDescription>
            </Alert>
          ) : null}
        </div>
      </article>

      {children ? <div className="space-y-5">{children}</div> : null}
    </div>
  );
}

