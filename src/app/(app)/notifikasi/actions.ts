"use server";

import { revalidatePath } from "next/cache";

import { requireAppUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await requireAppUser();

  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");
}

export async function deleteNotificationAction(
  formData: FormData,
): Promise<void> {
  const user = await requireAppUser();
  const rawId = formData.get("notificationId");
  const notificationId = typeof rawId === "string" ? rawId.trim() : "";

  if (!notificationId) {
    return;
  }

  await prisma.notification.deleteMany({
    where: {
      id: notificationId,
      userId: user.id,
    },
  });

  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");
}
