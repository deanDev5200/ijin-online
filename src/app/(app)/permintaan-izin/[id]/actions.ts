"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireStaff } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import type { ActionState } from "@/lib/form-state";
import {
  approvalLabelForRole,
  isApprovalRole,
  pendingStatusForRole,
  positionForApprovalRole,
} from "@/lib/permissions/config";
import { PermissionWorkflowError } from "@/lib/permissions/errors";
import {
  createRequestNotifications,
  getActiveUserIdsByPosition,
  getActiveUserIdsByRole,
} from "@/lib/permissions/notifications";
import {
  getNextPendingApproval,
  getPendingApprovalForUser,
} from "@/lib/permissions/status";
import { decidePermissionSchema } from "@/lib/validations/permission";

function getFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

export async function decidePermissionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const parsed = decidePermissionSchema.safeParse({
    requestId: getFormValue(formData, "requestId"),
    decision: getFormValue(formData, "decision"),
    note: getFormValue(formData, "note"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali keputusan yang Anda masukkan.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { requestId, decision, note } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const request = await tx.permissionRequest.findUnique({
        where: { id: requestId },
        select: {
          id: true,
          status: true,
          purpose: true,
          requesterId: true,
          students: {
            select: {
              studentId: true,
            },
          },
          approvals: {
            orderBy: { step: "asc" },
            select: {
              id: true,
              step: true,
              role: true,
              status: true,
              approverId: true,
              label: true,
            },
          },
        },
      });

      if (!request) {
        throw new PermissionWorkflowError("Pengajuan tidak ditemukan.");
      }

      const currentApproval = getPendingApprovalForUser(user, request);

      if (!currentApproval) {
        throw new PermissionWorkflowError(
          "Pengajuan ini sudah selesai diproses atau bukan giliran Anda.",
        );
      }

      const isReject = decision === "REJECT";
      const nextApproval = isReject
        ? null
        : getNextPendingApproval(request, currentApproval.step);
      const currentLabel =
        currentApproval.label || approvalLabelForRole(currentApproval.role);
      const nextRole =
        nextApproval && isApprovalRole(nextApproval.role)
          ? nextApproval.role
          : null;
      const nextLabel = nextApproval
        ? nextApproval.label ||
          approvalLabelForRole(nextApproval.role)
        : null;
      const nextStatus = isReject
        ? "REJECTED"
        : nextApproval
          ? pendingStatusForRole(nextApproval.role) ?? "APPROVED"
          : "APPROVED";

      const claimed = await tx.permissionRequest.updateMany({
        where: {
          id: request.id,
          status: request.status,
        },
        data: {
          status: nextStatus,
          ...(isReject ? { rejectionReason: note } : {}),
        },
      });

      if (claimed.count === 0) {
        throw new PermissionWorkflowError(
          "Pengajuan ini baru saja diproses oleh penyetuju lain. Muat ulang halaman.",
        );
      }

      const stepClaim = await tx.approval.updateMany({
        where: {
          id: currentApproval.id,
          status: "PENDING",
        },
        data: {
          status: isReject ? "REJECTED" : "APPROVED",
          approverId: user.id,
          note: note.length > 0 ? note : null,
          actedAt: new Date(),
        },
      });

      if (stepClaim.count === 0) {
        throw new PermissionWorkflowError(
          "Persetujuan ini sudah diproses. Muat ulang halaman.",
        );
      }

      if (isReject) {
        // Tolak pada satu tahap menghentikan seluruh rantai persetujuan.
        await tx.approval.updateMany({
          where: {
            requestId: request.id,
            status: "PENDING",
          },
          data: {
            status: "CANCELLED",
          },
        });
      }

      const studentIds = request.students.map((student) => student.studentId);

      if (isReject) {
        const recipientIds = [...new Set([...studentIds, request.requesterId])]
          .filter((userId) => userId !== user.id);

        await createRequestNotifications(
          tx,
          recipientIds.map((userId) => ({
            userId,
            title: "Pengajuan izin ditolak",
            message: `Pengajuan "${request.purpose}" ditolak oleh ${currentLabel}. Alasan: ${note || "-"}`,
            requestId: request.id,
          })),
        );
        return;
      }

      if (nextApproval) {
        const nextRecipientIds = new Set<string>();

        if (nextApproval.approverId) {
          nextRecipientIds.add(nextApproval.approverId);
        } else if (nextRole) {
          const position = positionForApprovalRole(nextRole);

          if (position) {
            for (const userId of await getActiveUserIdsByPosition(tx, position)) {
              nextRecipientIds.add(userId);
            }
          }
        }

        await createRequestNotifications(tx, [
          ...[...nextRecipientIds]
            .filter((userId) => userId !== user.id)
            .map((userId) => ({
              userId,
              title: "Permintaan izin menunggu keputusan Anda",
              message: `Pengajuan "${request.purpose}" telah disetujui oleh ${currentLabel}. Mohon berikan keputusan sebagai ${nextLabel}.`,
              requestId: request.id,
            })),
          {
            userId: request.requesterId,
            title: "Pengajuan izin disetujui tahap ini",
            message: `Pengajuan "${request.purpose}" telah disetujui oleh ${currentLabel} dan kini menunggu keputusan ${nextLabel}.`,
            requestId: request.id,
          },
        ]);
        return;
      }

      // Tahap terakhir: pengajuan dinyatakan disetujui penuh.
      const finalRecipientIds = new Set<string>([
        ...studentIds,
        request.requesterId,
        ...(await getActiveUserIdsByRole(tx, "KEPALA_ASRAMA")),
        ...(await getActiveUserIdsByRole(tx, "STAFF_ASRAMA_TAMBAHAN")),
      ]);

      await createRequestNotifications(
        tx,
        [...finalRecipientIds]
          .filter((userId) => userId !== user.id)
          .map((userId) => ({
            userId,
            title: "Izin disetujui",
            message: `Pengajuan "${request.purpose}" telah disetujui penuh oleh ${currentLabel}. Izin dinyatakan berlaku.`,
            requestId: request.id,
          })),
      );
    });
  } catch (error) {
    if (error instanceof PermissionWorkflowError) {
      return {
        status: "error",
        message: error.message,
      };
    }

    console.error(error);

    return {
      status: "error",
      message: "Terjadi kesalahan saat menyimpan keputusan.",
    };
  }

  revalidatePath("/permintaan-izin");
  revalidatePath(`/permintaan-izin/${requestId}`);
  revalidatePath("/riwayat-approval");
  revalidatePath("/riwayat-request");
  revalidatePath(`/riwayat-request/${requestId}`);
  revalidatePath("/dashboard");
  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");

  redirect(`/permintaan-izin/${requestId}?updated=1`);
}
