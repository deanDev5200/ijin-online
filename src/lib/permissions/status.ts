import type {
  ApprovalStatus,
  ApprovalRole as DatabaseApprovalRole,
  RequestStatus,
  Role,
} from "@/generated/prisma/enums";
import type { StaffPosition } from "./positions";

import {
  APPROVAL_ROLE_DESCRIPTIONS,
  APPROVAL_ROLE_LABELS,
  approvalRolesForPositions,
  isApprovalRole,
  pendingStatusForRole,
  positionForApprovalRole,
  type ApprovalRole,
} from "./config";

export const PENDING_STATUSES = [
  "PENDING_MENTOR",
  "PENDING_DORM_STAFF",
  "PENDING_DORM_HEAD",
  "PENDING_WAKASEK",
] as const;

export type PendingStatus = (typeof PENDING_STATUSES)[number];

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING_MENTOR: "Menunggu Pembina / Matta Pitta",
  PENDING_DORM_STAFF: "Menunggu Staf Asrama",
  PENDING_DORM_HEAD: "Menunggu Kepala Asrama",
  PENDING_WAKASEK: "Menunggu Wakasek",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
};

export const APPROVAL_STATUS_LABELS = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
} as const;

export type ApprovalStepConfig = {
  step: number;
  role: ApprovalRole;
  pendingStatus: PendingStatus;
  title: string;
  description: string;
};

export type ApprovalRowLike = {
  id: string;
  step: number;
  role: DatabaseApprovalRole;
  status: ApprovalStatus;
  approverId?: string | null;
  label?: string | null;
};

export type RequestApprovalLike = {
  status: RequestStatus;
  approvals: ApprovalRowLike[];
};

export type ApprovalUser = {
  id: string;
  role: Role;
  positions?: readonly StaffPosition[] | null;
};

function toApprovalRole(role: DatabaseApprovalRole): ApprovalRole | null {
  return isApprovalRole(role) ? role : null;
}

export function isPendingStatus(status: RequestStatus): status is PendingStatus {
  return (PENDING_STATUSES as readonly RequestStatus[]).includes(status);
}

export function getStageFromApproval(
  approval: ApprovalRowLike,
): ApprovalStepConfig | null {
  const role = toApprovalRole(approval.role);
  const pendingStatus = role ? pendingStatusForRole(role) : null;

  if (!role || !pendingStatus) {
    return null;
  }

  return {
    step: approval.step,
    role,
    pendingStatus,
    title: APPROVAL_ROLE_LABELS[role],
    description: APPROVAL_ROLE_DESCRIPTIONS[role],
  };
}

function sortedApprovals(request: RequestApprovalLike): ApprovalRowLike[] {
  return [...request.approvals].sort((a, b) => a.step - b.step);
}

/** Step yang benar-benar sedang menunggu keputusan (step terendah PENDING). */
export function getCurrentApproval(
  request: RequestApprovalLike,
): ApprovalRowLike | null {
  return (
    sortedApprovals(request).find((approval) => approval.status === "PENDING") ??
    null
  );
}

/** Step PENDING berikutnya setelah step tertentu. */
export function getNextPendingApproval(
  request: RequestApprovalLike,
  afterStep: number,
): ApprovalRowLike | null {
  return (
    sortedApprovals(request).find(
      (approval) => approval.status === "PENDING" && approval.step > afterStep,
    ) ?? null
  );
}

/**
 * Apakah pengguna boleh memberikan keputusan pada step ini?
 *
 * - Step Pembina/Matta Pitta diikat ke satu akun melalui `approverId`.
 * - Step jabatan dicocokkan dengan daftar jabatan pengguna.
 */
export function userMatchesApproval(
  user: ApprovalUser,
  approval: ApprovalRowLike,
): boolean {
  if (approval.approverId) {
    return approval.approverId === user.id;
  }

  const role = toApprovalRole(approval.role);

  if (!role) {
    return false;
  }

  const requiredPosition = positionForApprovalRole(role);

  if (!requiredPosition) {
    return false;
  }

  // Jabatan yang ditentukan admin adalah sumber kebenaran; peran akun tidak
  // lagi otomatis memberi hak persetujuan.
  const positions = user.positions ?? [];

  return approvalRolesForPositions(positions).includes(role);
}

/** Peran persetujuan yang dapat dijalankan pengguna berdasarkan jabatannya. */
export function approvalRolesForUser(user: ApprovalUser): ApprovalRole[] {
  return approvalRolesForPositions(user.positions ?? []);
}

/**
 * Filter Prisma untuk antrean persetujuan pengguna.
 *
 * `request.status` selalu menunjukkan tahap yang sedang berjalan, sehingga
 * hanya penyetuju pada tahap itu yang melihat pengajuan di antrean.
 */
export function actionableRequestScopes(user: ApprovalUser): Array<{
  status: RequestStatus;
  approvals: {
    some: {
      status: "PENDING";
      approverId: string | null;
      role?: DatabaseApprovalRole;
    };
  };
}> {
  const scopes: Array<{
    status: RequestStatus;
    approvals: {
      some: {
        status: "PENDING";
        approverId: string | null;
        role?: DatabaseApprovalRole;
      };
    };
  }> = [
    {
      status: "PENDING_MENTOR",
      approvals: {
        some: { status: "PENDING", approverId: user.id },
      },
    },
  ];

  for (const role of approvalRolesForUser(user)) {
    const status = pendingStatusForRole(role);

    if (!status) {
      continue;
    }

    scopes.push({
      status,
      approvals: {
        some: { status: "PENDING", approverId: null, role },
      },
    });
  }

  return scopes;
}

/** Hanya step aktif (terendah) yang boleh diputuskan pengguna. */
export function getPendingApprovalForUser(
  user: ApprovalUser,
  request: RequestApprovalLike,
): ApprovalRowLike | null {
  const current = getCurrentApproval(request);

  if (!current || !isPendingStatus(request.status)) {
    return null;
  }

  return userMatchesApproval(user, current) ? current : null;
}

export function canUserActOnRequest(
  user: ApprovalUser,
  request: RequestApprovalLike,
): boolean {
  return getPendingApprovalForUser(user, request) !== null;
}

export function canUserViewStaffRequest(
  user: ApprovalUser,
  request: RequestApprovalLike,
): boolean {
  return request.approvals.some((approval) =>
    userMatchesApproval(user, approval),
  );
}
