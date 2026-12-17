"use server";

import { revalidatePath } from "next/cache";

import { requireStaff } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import type { ActionState } from "@/lib/form-state";

export async function deleteApprovalHistoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();
  const rawId = formData.get("approvalId");
  const approvalId = typeof rawId === "string" ? rawId : "";

  if (!approvalId) {
    return { status: "error", message: "Riwayat tidak valid." };
  }

  const result = await prisma.approval.deleteMany({
    where: {
      id: approvalId,
      approverId: user.id,
      status: { not: "PENDING" },
    },
  });

  if (result.count === 0) {
    return {
      status: "error",
      message: "Riwayat tidak ditemukan atau tidak dapat dihapus.",
    };
  }

  revalidatePath("/riwayat-approval");
  revalidatePath("/dashboard");
  revalidatePath("/monitoring-dispen");

  return { status: "success", message: "Riwayat dihapus." };
}
