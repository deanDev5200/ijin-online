"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/lib/auth/guards";
import { STAFF_ROLES } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";
import {
  addDaysToDateOnly,
  countDaysInclusive,
  formatDateRange,
  formatDateOnly,
  getCurrentTimeInJakarta,
  getTodayInJakarta,
  toDateOnly,
} from "@/lib/permissions/dates";
import {
  approvalLabel,
  getPermissionTypeConfig,
  hasField,
  isApprovalRole,
  pendingStatusForRole,
  positionForApprovalRole,
  requiresSingleStudent,
} from "@/lib/permissions/config";
import {
  readDepositItemsFormData,
  serializeDepositItems,
} from "@/lib/permissions/deposit-items";
import {
  type PermissionRequestFormState,
  type PermissionRequestFormValues,
} from "@/lib/permissions/form-state";
import { createRequestNotifications, getActiveUserIdsByPosition } from "@/lib/permissions/notifications";
import { getPermissionSettings } from "@/lib/permissions/settings";
import { createPermissionSchema } from "@/lib/validations/permission";

function getFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

export async function createPermissionRequestAction(
  _previousState: PermissionRequestFormState,
  formData: FormData,
): Promise<PermissionRequestFormState> {
  const user = await requireRole("SISWA", ...STAFF_ROLES);
  const isStaff = user.role !== "SISWA";

  const rawStudentIds = formData
    .getAll("studentIds")
    .filter((value): value is string => typeof value === "string");

  const typeId = getFormValue(formData, "typeId");

  const type = await prisma.permissionType.findFirst({
    where: {
      id: typeId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      approvalRoles: true,
      mentorRole: true,
      requiredFields: true,
      fieldLabels: true,
      approvalLabels: true,
      formGuide: true,
    },
  });

  if (!type) {
    return {
      status: "error",
      message: "Jenis izin yang dipilih tidak tersedia.",
      fieldErrors: {
        typeId: ["Pilih jenis izin yang aktif."],
      },
    };
  }

  const config = getPermissionTypeConfig(type);
  const studentIds = isStaff
    ? Array.from(new Set(rawStudentIds.filter((id) => id !== user.id)))
    : requiresSingleStudent(config)
      ? [user.id]
      : Array.from(new Set([user.id, ...rawStudentIds]));
  const depositItems = readDepositItemsFormData(formData);
  const today = getTodayInJakarta();
  const needsRange = hasField(config, "endDate");
  const startDateValue =
    getFormValue(formData, "startDate") || (hasField(config, "startDate") ? "" : today);
  const endDateValue = needsRange
    ? getFormValue(formData, "endDate") || startDateValue
    : startDateValue;

  const values: PermissionRequestFormValues = {
    typeId: type.id,
    mentorId: isStaff ? "" : getFormValue(formData, "mentorId"),
    purpose: hasField(config, "purpose")
      ? getFormValue(formData, "purpose")
      : `Pengajuan ${type.name}`,
    place: hasField(config, "place") ? getFormValue(formData, "place") : "",
    dateMode: needsRange ? "range" : "single",
    startDate: startDateValue,
    endDate: endDateValue,
    startTime: hasField(config, "time") ? getFormValue(formData, "startTime") : "",
    endTime: hasField(config, "time") ? getFormValue(formData, "endTime") : "",
    departureTime: hasField(config, "departureTime")
      ? getFormValue(formData, "departureTime")
      : "",
    returnTime: hasField(config, "returnTime")
      ? getFormValue(formData, "returnTime")
      : "",
    studentIds,
    depositItems,
    visitorName: hasField(config, "visitorName")
      ? getFormValue(formData, "visitorName")
      : "",
    phoneUse: hasField(config, "phoneUse")
      ? getFormValue(formData, "phoneUse")
      : "",
    additionalNotes: hasField(config, "additionalNotes")
      ? getFormValue(formData, "additionalNotes")
      : "",
  };

  const parsed = createPermissionSchema(config, {
    requireMentor: !isStaff,
    requireStudents: !isStaff,
  }).safeParse(values);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Periksa kembali data yang Anda masukkan.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  const data = parsed.data;
  const settings = await getPermissionSettings();
  const earliestStart = addDaysToDateOnly(today, settings.minLeadDays);

  const mentor = isStaff
    ? null
    : await prisma.user.findFirst({
        where: {
          id: data.mentorId,
          isActive: true,
          role: { notIn: ["SISWA", "ADMIN"] },
          ...(config.mentorRole === "MATTA_PITTA"
            ? { positions: { some: { position: "MATTA_PITTA" } } }
            : {}),
        },
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      });

  const mentorLabel =
    config.mentorRole === "MATTA_PITTA" ? "Matta Pitta" : "Pembina";

  if (!isStaff && !mentor) {
    return {
      status: "error",
      message: `${mentorLabel} yang dipilih tidak valid.`,
      fieldErrors: {
        mentorId: [`Pilih ${mentorLabel} non-siswa yang aktif dan terdaftar.`],
      },
      values,
    };
  }

  if (data.startDate < earliestStart) {
    return {
      status: "error",
      message: "Tanggal izin belum memenuhi ketentuan pengajuan.",
      fieldErrors: {
        startDate: [
          settings.minLeadDays === 0
            ? "Tanggal izin tidak boleh sebelum hari ini."
            : `Izin harus diajukan minimal ${settings.minLeadDays} hari sebelum tanggal mulai (paling cepat ${formatDateOnly(toDateOnly(earliestStart))}).`,
        ],
      },
      values,
    };
  }

  const nowTime = getCurrentTimeInJakarta();
  const startTimeValue = hasField(config, "departureTime")
    ? data.departureTime
    : hasField(config, "time")
      ? data.startTime
      : "";
  const startTimeField = hasField(config, "departureTime")
    ? "departureTime"
    : "startTime";

  if (startTimeValue && data.startDate === today && startTimeValue < nowTime) {
    return {
      status: "error",
      message: "Waktu yang dipilih sudah lewat.",
      fieldErrors: {
        [startTimeField]: [
          "Waktu mulai/pulang tidak boleh sudah lewat. Pilih waktu yang masih akan datang.",
        ],
      },
      values,
    };
  }

  const maxRangeDays =
    hasField(config, "departureTime") && hasField(config, "returnTime")
      ? Math.max(settings.maxRangeDays, 2)
      : settings.maxRangeDays;

  if (countDaysInclusive(data.startDate, data.endDate) > maxRangeDays) {
    return {
      status: "error",
      message: "Durasi izin melebihi batas yang ditetapkan.",
      fieldErrors: {
        endDate: [
          `Durasi izin maksimal ${maxRangeDays} hari kalender.`,
        ],
      },
      values,
    };
  }

  const students = isStaff
    ? data.studentIds.length > 0
      ? await prisma.user.findMany({
          where: {
            id: { in: data.studentIds },
            role: "SISWA",
            isActive: true,
          },
          select: {
            id: true,
            fullName: true,
          },
        })
      : []
    : await prisma.user.findMany({
        where: {
          id: { in: data.studentIds },
          role: "SISWA",
          isActive: true,
        },
        select: {
          id: true,
          fullName: true,
        },
      });

  if (students.length !== data.studentIds.length) {
    return {
      status: "error",
      message: "Beberapa siswa yang dipilih tidak valid atau tidak aktif.",
      fieldErrors: {
        studentIds: ["Periksa kembali siswa yang dipilih."],
      },
      values,
    };
  }

  const startDate = toDateOnly(data.startDate);
  const endDate = needsRange ? toDateOnly(data.endDate) : startDate;
  const dateLabel = formatDateRange(startDate, endDate);
  // Izin Pulang stores its departure/arrival clocks in the shared time columns.
  const storedStartTime = hasField(config, "departureTime")
    ? data.departureTime
    : data.startTime;
  const storedEndTime = hasField(config, "returnTime")
    ? data.returnTime
    : data.endTime;
  // Tenaga kependidikan tidak memerlukan Pembina/Matta Pitta. Pengajuan mereka
  // langsung masuk ke tahap jabatan berikutnya. Tahap yang dipegang pemohon
  // sendiri dilewati agar pengajuan tidak menunggu persetujuan diri sendiri.
  const staffApprovalRoles = isStaff
    ? config.approvalRoles.filter((role) => {
        const position = positionForApprovalRole(role);

        return !position || !user.positions.includes(position);
      })
    : config.approvalRoles;

  const approvalSteps = [
    ...(!isStaff && mentor
      ? [
          {
            role: "PEMBINA" as const,
            label: mentorLabel,
            approverId: mentor.id,
          },
        ]
      : []),
    ...staffApprovalRoles.map((role) => ({
      role,
      label: approvalLabel(config, role),
      approverId: null,
    })),
  ];

  const firstApproval = approvalSteps[0] ?? null;
  const initialStatus = firstApproval
    ? pendingStatusForRole(firstApproval.role) ?? "APPROVED"
    : "APPROVED";

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.permissionRequest.create({
      data: {
        typeId: type.id,
        requesterId: user.id,
        mentorId: mentor?.id ?? null,
        purpose: data.purpose,
        place: data.place,
        startDate,
        endDate,
        startTime: storedStartTime,
        endTime: storedEndTime,
        visitorName: data.visitorName || null,
        phoneUse: data.phoneUse || null,
        additionalNotes: data.additionalNotes || null,
        depositItems: hasField(config, "depositItems")
          ? serializeDepositItems(data.depositItems)
          : null,
        status: initialStatus,
        students:
          data.studentIds.length > 0
            ? {
                create: data.studentIds.map((studentId) => ({
                  studentId,
                  isRequester: studentId === user.id,
                })),
              }
            : undefined,
        ...(approvalSteps.length > 0
          ? {
              approvals: {
                create: approvalSteps.map((step, index) => ({
                  step: index + 1,
                  role: step.role,
                  label: step.label,
                  approverId: step.approverId,
                  status: "PENDING" as const,
                })),
              },
            }
          : {}),
      },
      select: {
        id: true,
      },
    });

    const firstRecipientIds = new Set<string>();

    if (firstApproval) {
      if (firstApproval.approverId) {
        firstRecipientIds.add(firstApproval.approverId);
      } else if (isApprovalRole(firstApproval.role)) {
        const position = positionForApprovalRole(firstApproval.role);

        if (position) {
          for (const userId of await getActiveUserIdsByPosition(tx, position)) {
            firstRecipientIds.add(userId);
          }
        }
      }
    }

    const firstLabel = firstApproval?.label ?? null;

    await createRequestNotifications(tx, [
      ...(mentor && mentor.id !== user.id
        ? [
            {
              userId: mentor.id,
              title: `Anda dipilih sebagai ${mentorLabel}`,
              message: `${user.fullName} memilih Anda sebagai ${mentorLabel} pada pengajuan "${data.purpose}" (${dateLabel}). Mohon berikan keputusan persetujuan.`,
              requestId: created.id,
            },
          ]
        : []),
      ...[...firstRecipientIds]
        .filter((userId) => userId !== user.id && userId !== mentor?.id)
        .map((userId) => ({
          userId,
          title: "Permintaan izin menunggu keputusan Anda",
          message: `Pengajuan "${data.purpose}" dari ${user.fullName} menunggu keputusan Anda${firstLabel ? ` sebagai ${firstLabel}` : ""}.`,
          requestId: created.id,
        })),
      {
        userId: user.id,
        title: "Pengajuan izin terkirim",
        message: firstApproval
          ? `Pengajuan "${data.purpose}" berhasil dikirim dan menunggu keputusan ${firstLabel}.`
          : `Pengajuan "${data.purpose}" berhasil dikirim dan langsung disetujui.`,
        requestId: created.id,
      },
      ...students
        .filter((student) => student.id !== user.id)
        .map((student) => ({
          userId: student.id,
          title: "Anda tercantum dalam pengajuan izin",
          message: `${user.fullName} mencantumkan Anda dalam pengajuan "${data.purpose}" pada ${dateLabel}.`,
          requestId: created.id,
        })),
    ]);

    return created;
  });

  revalidatePath("/riwayat-request");
  revalidatePath("/dashboard");
  revalidatePath("/notifikasi");
  revalidatePath("/", "layout");

  redirect(`/riwayat-request/${request.id}?created=1`);
}
