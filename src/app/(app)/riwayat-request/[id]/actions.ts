"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { STAFF_ROLES } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";
import type { ActionState } from "@/lib/form-state";
import {
  getDispensationPhase,
  getSchoolDateTime,
} from "@/lib/permissions/dispensation";
import {
  createRequestNotifications,
  getActiveUserIdsByPosition,
} from "@/lib/permissions/notifications";
import { getPermissionSettings } from "@/lib/permissions/settings";
import { getCurrentTime } from "@/lib/permissions/time";
import {
  approvalLabelForRole,
  isApprovalRole,
  pendingStatusForRole,
  positionForApprovalRole,
} from "@/lib/permissions/config";
import { countDaysInclusive, toDateOnly } from "@/lib/permissions/dates";
import {
  cancelPermissionSchema,
  timeOfDaySchema,
} from "@/lib/validations/permission";
import { z } from "zod";

const extensionSchema = z.object({
  requestId: z.string().min(1),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal selesai tidak valid."),
  endTime: timeOfDaySchema,
});

function getFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

async function deleteOwnRequest(
  requestId: string,
  userId: string,
): Promise<boolean> {
  const deleted = await prisma.permissionRequest.deleteMany({
    where: {
      id: requestId,
      requesterId: userId,
    },
  });

  return deleted.count > 0;
}

function revalidateRequestPaths(requestId: string): void {
  revalidatePath("/riwayat-request");
  revalidatePath(`/riwayat-request/${requestId}`);
  revalidatePath("/dashboard");
  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");
}

export async function cancelPermissionRequestAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SISWA", ...STAFF_ROLES);
  const rawRequestId = formData.get("requestId");

  const parsed = cancelPermissionSchema.safeParse({
    requestId: typeof rawRequestId === "string" ? rawRequestId : "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Pengajuan tidak valid.",
    };
  }

  const requestId = parsed.data.requestId;

  try {
    const deleted = await deleteOwnRequest(requestId, user.id);

    if (!deleted) {
      return {
        status: "error",
        message: "Pengajuan tidak ditemukan atau sudah tidak tersedia.",
      };
    }
  } catch (error) {
    console.error(error);

    return {
      status: "error",
      message: "Terjadi kesalahan saat membatalkan pengajuan.",
    };
  }

  revalidateRequestPaths(requestId);

  redirect("/riwayat-request?cancelled=1");
}

export async function deletePermissionRequestAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SISWA", ...STAFF_ROLES);
  const rawRequestId = formData.get("requestId");

  const parsed = cancelPermissionSchema.safeParse({
    requestId: typeof rawRequestId === "string" ? rawRequestId : "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Pengajuan tidak valid.",
    };
  }

  const requestId = parsed.data.requestId;

  try {
    const deleted = await deleteOwnRequest(requestId, user.id);

    if (!deleted) {
      return {
        status: "error",
        message: "Pengajuan tidak ditemukan atau sudah tidak tersedia.",
      };
    }
  } catch (error) {
    console.error(error);

    return {
      status: "error",
      message: "Terjadi kesalahan saat menghapus riwayat izin.",
    };
  }

  revalidateRequestPaths(requestId);

  redirect("/riwayat-request?deleted=1");
}

export async function endDispensationEarlyAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SISWA");
  const parsed = cancelPermissionSchema.safeParse({
    requestId: getFormValue(formData, "requestId"),
  });

  if (!parsed.success) {
    return { status: "error", message: "Data dispen tidak valid." };
  }

  const entry = await prisma.permissionRequestStudent.findUnique({
    where: {
      requestId_studentId: {
        requestId: parsed.data.requestId,
        studentId: user.id,
      },
    },
    select: {
      endedAt: true,
      request: {
        select: {
          id: true,
          requesterId: true,
          purpose: true,
          status: true,
          startDate: true,
          endDate: true,
          startTime: true,
          endTime: true,
        },
      },
    },
  });

  if (
    !entry ||
    entry.endedAt ||
    entry.request.status !== "APPROVED"
  ) {
    return {
      status: "error",
      message: "Dispen tidak ditemukan atau sudah tidak dapat diakhiri.",
    };
  }

  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.request.startTime) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.request.endTime)
  ) {
    return {
      status: "error",
      message: "Dispen ini tidak memiliki jadwal waktu yang bisa diakhiri.",
    };
  }

  const start = getSchoolDateTime(entry.request.startDate, entry.request.startTime);
  const end = getSchoolDateTime(entry.request.endDate, entry.request.endTime);
  const now = getCurrentTime();

  if (getDispensationPhase(start, end, now) !== "active") {
    return {
      status: "error",
      message: "Dispen hanya dapat diakhiri saat sedang berlangsung.",
    };
  }

  const updatedCount = await prisma.$transaction(async (tx) => {
    const result = await tx.permissionRequestStudent.updateMany({
      where: {
        requestId: entry.request.id,
        studentId: user.id,
        endedAt: null,
      },
      data: { endedAt: now },
    });

    if (result.count !== 1) {
      return result.count;
    }

    if (entry.request.requesterId !== user.id) {
      await tx.notification.create({
        data: {
          userId: entry.request.requesterId,
          title: "Siswa mengakhiri dispen",
          message: `${user.fullName} mengakhiri dispen "${entry.request.purpose}" lebih awal.`,
          requestId: entry.request.id,
        },
      });
    }

    return result.count;
  });

  if (updatedCount !== 1) {
    return {
      status: "error",
      message: "Dispen sudah diakhiri. Muat ulang halaman.",
    };
  }

  revalidatePath("/monitoring-dispen");
  revalidatePath("/dispen-hari-ini");
  revalidatePath("/rekap-dispen");
  revalidateRequestPaths(entry.request.id);

  return { status: "success", message: "Dispen berhasil diakhiri." };
}

export async function extendDispensationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SISWA");
  const parsed = extensionSchema.safeParse({
    requestId: getFormValue(formData, "requestId"),
    endDate: getFormValue(formData, "endDate"),
    endTime: getFormValue(formData, "endTime"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali tanggal dan waktu selesai.",
    };
  }

  const request = await prisma.permissionRequest.findUnique({
    where: { id: parsed.data.requestId },
    select: {
      id: true,
      typeId: true,
      mentorId: true,
      purpose: true,
      place: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      visitorName: true,
      phoneUse: true,
      additionalNotes: true,
      depositItems: true,
      status: true,
      students: {
        where: { studentId: user.id },
        select: { endedAt: true },
      },
      approvals: {
        orderBy: { step: "asc" },
        select: { step: true, role: true, label: true },
      },
      extensions: {
        where: { status: { in: ["PENDING_MENTOR", "PENDING_DORM_STAFF", "PENDING_DORM_HEAD", "PENDING_WAKASEK", "APPROVED"] } },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (
    !request ||
    request.status !== "APPROVED" ||
    request.students.length !== 1 ||
    request.students[0].endedAt
  ) {
    return {
      status: "error",
      message: "Dispen tidak ditemukan atau tidak dapat diperpanjang.",
    };
  }

  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(request.startTime) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(request.endTime) ||
    request.approvals.length === 0
  ) {
    return {
      status: "error",
      message: "Dispen ini belum memiliki waktu atau tahapan approval yang dapat diperpanjang.",
    };
  }

  if (request.extensions.length > 0) {
    return {
      status: "error",
      message: "Dispen ini sudah memiliki perpanjangan yang masih aktif.",
    };
  }

  const requestedEndDate = toDateOnly(parsed.data.endDate);
  if (
    Number.isNaN(requestedEndDate.getTime()) ||
    requestedEndDate.toISOString().slice(0, 10) !== parsed.data.endDate
  ) {
    return {
      status: "error",
      message: "Tanggal selesai tidak valid.",
    };
  }

  const originalEnd = getSchoolDateTime(request.endDate, request.endTime);
  const requestedEnd = getSchoolDateTime(requestedEndDate, parsed.data.endTime);
  const now = getCurrentTime();

  if (
    getDispensationPhase(
      getSchoolDateTime(request.startDate, request.startTime),
      originalEnd,
      now,
    ) === "done" ||
    requestedEnd <= originalEnd
  ) {
    return {
      status: "error",
      message: "Tanggal dan waktu perpanjangan harus setelah jadwal dispen yang disetujui.",
    };
  }

  const settings = await getPermissionSettings();
  if (
    countDaysInclusive(
      request.endDate.toISOString().slice(0, 10),
      parsed.data.endDate,
    ) > settings.maxRangeDays
  ) {
    return {
      status: "error",
      message: `Durasi perpanjangan maksimal ${settings.maxRangeDays} hari kalender.`,
    };
  }

  const firstApproval = request.approvals[0];
  const initialStatus =
    pendingStatusForRole(firstApproval.role) ?? "APPROVED";

  try {
    await prisma.$transaction(async (tx) => {
      const created = await tx.permissionRequest.create({
        data: {
          typeId: request.typeId,
          requesterId: user.id,
          mentorId: request.mentorId,
          extensionOfId: request.id,
          purpose: request.purpose,
          place: request.place,
          startDate: request.endDate,
          endDate: requestedEndDate,
          startTime: request.endTime,
          endTime: parsed.data.endTime,
          visitorName: request.visitorName,
          phoneUse: request.phoneUse,
          additionalNotes: request.additionalNotes,
          depositItems: request.depositItems,
          status: initialStatus,
          students: {
            create: { studentId: user.id, isRequester: true },
          },
          approvals: {
            create: request.approvals.map((approval) => ({
              step: approval.step,
              role: approval.role,
              label: approval.label,
              approverId:
                approval.role === "PEMBINA" ? request.mentorId : null,
              status: "PENDING",
            })),
          },
        },
        select: { id: true },
      });

      const recipients = new Set<string>();
      if (firstApproval.role === "PEMBINA" && request.mentorId) {
        recipients.add(request.mentorId);
      } else if (isApprovalRole(firstApproval.role)) {
        const position = positionForApprovalRole(firstApproval.role);
        if (position) {
          for (const id of await getActiveUserIdsByPosition(tx, position)) {
            recipients.add(id);
          }
        }
      }

      await createRequestNotifications(tx, [
        ...[...recipients]
          .filter((id) => id !== user.id)
          .map((id) => ({
            userId: id,
            title: "Perpanjangan dispen menunggu keputusan",
            message: `Perpanjangan dispen "${request.purpose}" dari ${user.fullName} menunggu persetujuan ${approvalLabelForRole(firstApproval.role)}.`,
            requestId: created.id,
          })),
        {
          userId: user.id,
          title: "Permintaan perpanjangan dispen terkirim",
          message: `Permintaan perpanjangan dispen "${request.purpose}" berhasil dikirim dan menunggu persetujuan.`,
          requestId: created.id,
        },
      ]);
    });
  } catch (error) {
    console.error(error);
    return {
      status: "error",
      message: "Terjadi kesalahan saat mengirim permintaan perpanjangan.",
    };
  }

  revalidatePath("/riwayat-request");
  revalidatePath("/monitoring-dispen");
  revalidatePath("/dashboard");
  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");

  return {
    status: "success",
    message: "Permintaan perpanjangan terkirim dan menunggu persetujuan.",
  };
}
