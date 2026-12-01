"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import type { ActionState } from "@/lib/form-state";
import { cancelPermissionSchema } from "@/lib/validations/permission";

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
  const user = await requireRole("SISWA");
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
  const user = await requireRole("SISWA");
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
