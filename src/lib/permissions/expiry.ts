import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/db";
import { formatDateOnly, getTodayInJakarta, toDateOnly } from "./dates";
import { createRequestNotifications } from "./notifications";
import { PENDING_STATUSES } from "./status";
import { getDatabaseNow } from "./time";

const EXPIRY_TITLE = "Pengajuan izin habis waktu";

const EXPIRABLE_STATUSES = [...PENDING_STATUSES, "APPROVED"] as const;

/**
 * Marks pending or approved requests whose leave date has ended as EXPIRED,
 * cancels their pending approvals, and notifies everyone involved.
 *
 * This is idempotent: once a request is EXPIRED it is no longer selected, so
 * repeated calls on subsequent page views do not create duplicate notices.
 */
export const syncExpiredPermissionRequests = cache(async (): Promise<number> => {
  const now = await getDatabaseNow();
  const cutoff = toDateOnly(getTodayInJakarta(now));

  const candidates = await prisma.permissionRequest.findMany({
    where: {
      status: { in: [...EXPIRABLE_STATUSES] },
      endDate: { lt: cutoff },
    },
    select: {
      id: true,
      purpose: true,
      endDate: true,
      requesterId: true,
      students: {
        select: { studentId: true },
      },
    },
    orderBy: { endDate: "asc" },
  });

  if (candidates.length === 0) {
    return 0;
  }

  let expiredCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const request of candidates) {
      const claimed = await tx.permissionRequest.updateMany({
        where: {
          id: request.id,
          status: { in: [...EXPIRABLE_STATUSES] },
        },
        data: {
          status: "EXPIRED",
          expiredAt: now,
        },
      });

      if (claimed.count === 0) {
        continue;
      }

      expiredCount += 1;

      await tx.approval.updateMany({
        where: {
          requestId: request.id,
          status: "PENDING",
        },
        data: { status: "CANCELLED" },
      });

      const recipientIds = [
        request.requesterId,
        ...request.students.map((student) => student.studentId),
      ];
      const message = `Masa berlaku izin "${
        request.purpose
      }" telah berakhir pada ${formatDateOnly(
        request.endDate,
      )}. Status pengajuan sekarang kedaluwarsa.`;

      await createRequestNotifications(
        tx,
        [...new Set(recipientIds)].map((userId) => ({
          userId,
          title: EXPIRY_TITLE,
          message,
          requestId: request.id,
        })),
      );
    }
  });

  return expiredCount;
});
