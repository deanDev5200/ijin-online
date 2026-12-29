import { z } from "zod";

import {
  APPROVAL_ROLES,
  fieldLabel,
  hasField,
  PERMISSION_FIELDS,
  type PermissionTypeConfig,
} from "@/lib/permissions/config";
import { compactDepositItems } from "@/lib/permissions/deposit-items";
import { addDaysToDateOnly } from "@/lib/permissions/dates";

export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Tanggal tidak valid.");

export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Gunakan format jam HH:MM.");

export const approvalRolesSchema = z
  .array(z.enum(APPROVAL_ROLES))
  .min(1, "Pilih minimal satu penyetuju izin.")
  .max(APPROVAL_ROLES.length, `Maksimal ${APPROVAL_ROLES.length} penyetuju izin.`)
  .refine((roles) => new Set(roles).size === roles.length, {
    message: "Penyetuju izin tidak boleh duplikat.",
  });

export const requiredFieldsSchema = z
  .array(z.enum(PERMISSION_FIELDS))
  .min(1, "Pilih minimal satu field wajib.");

export const depositItemSchema = z.object({
  name: z.string().trim().max(120, "Nama barang maksimal 120 karakter."),
  quantity: z.string().trim().max(30, "Jumlah maksimal 30 karakter."),
  unit: z.string().trim().max(30, "Satuan maksimal 30 karakter."),
  note: z.string().trim().max(200, "Keterangan maksimal 200 karakter."),
});

/**
 * The base form is permissive; required fields are decided by the selected
 * permission type so every form follows its configured PDF template.
 */
export function createPermissionSchema(
  config: PermissionTypeConfig,
  options: { requireMentor?: boolean; requireStudents?: boolean } = {},
) {
  const requireMentor = options.requireMentor ?? true;
  const requireStudents = options.requireStudents ?? true;

  return z
    .object({
      typeId: z.string().min(1, "Pilih jenis izin."),
      mentorId: requireMentor
        ? z.string().min(1, "Pilih Pembina / Matta Pitta yang terlibat.")
        : z.string(),
      dateMode: z.enum(["single", "range"]),
      purpose: z.string().trim().max(200, "Keterangan maksimal 200 karakter."),
      place: z.string().trim().max(150, "Tempat maksimal 150 karakter."),
      startDate: dateOnlySchema,
      endDate: dateOnlySchema,
      startTime: z.string(),
      endTime: z.string(),
      departureTime: z.string(),
      returnTime: z.string(),
      depositItems: z.array(depositItemSchema).max(10, "Maksimal 10 barang."),
      studentIds: requireStudents
        ? z.array(z.string().min(1)).min(1, "Pilih minimal satu siswa.")
        : z.array(z.string().min(1)),
      visitorName: z
        .string()
        .trim()
        .max(120, "Nama pengunjung maksimal 120 karakter."),
      phoneUse: z
        .string()
        .trim()
        .max(500, "Keterangan penggunaan HP maksimal 500 karakter."),
      additionalNotes: z
        .string()
        .trim()
        .max(1000, "Catatan maksimal 1000 karakter."),
    })
    .superRefine((data, ctx) => {
      if (hasField(config, "depositItems")) {
        const filledItems = compactDepositItems(data.depositItems);

        if (filledItems.length === 0) {
          ctx.addIssue({
            code: "custom",
            message: "Isi minimal satu barang titipan.",
            path: ["depositItems"],
          });
        }

        data.depositItems.forEach((item, index) => {
          if (!item.name && !item.quantity && !item.unit && !item.note) {
            return;
          }

          if (item.name.length < 2) {
            ctx.addIssue({
              code: "custom",
              message: "Nama barang minimal 2 karakter.",
              path: [`depositItems.${index}.name`],
            });
          }

          if (!item.quantity) {
            ctx.addIssue({
              code: "custom",
              message: "Jumlah barang wajib diisi.",
              path: [`depositItems.${index}.quantity`],
            });
          }
        });
      }

      if (hasField(config, "purpose") && data.purpose.length < 5) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "purpose")} minimal 5 karakter.`,
          path: ["purpose"],
        });
      }

      if (hasField(config, "place") && data.place.length < 3) {
        ctx.addIssue({
          code: "custom",
          message: "Tempat minimal 3 karakter.",
          path: ["place"],
        });
      }

      if (hasField(config, "visitorName") && data.visitorName.length < 3) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "visitorName")} minimal 3 karakter.`,
          path: ["visitorName"],
        });
      }

      if (hasField(config, "phoneUse") && data.phoneUse.length < 5) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "phoneUse")} minimal 5 karakter.`,
          path: ["phoneUse"],
        });
      }

      if (hasField(config, "additionalNotes") && data.additionalNotes.length < 5) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "additionalNotes")} minimal 5 karakter.`,
          path: ["additionalNotes"],
        });
      }

      const parsedStartDate = dateOnlySchema.safeParse(data.startDate);
      const parsedEndDate = dateOnlySchema.safeParse(data.endDate);
      const parsedDepartureTime = hasField(config, "departureTime")
        ? timeOfDaySchema.safeParse(data.departureTime)
        : null;
      const parsedReturnTime = hasField(config, "returnTime")
        ? timeOfDaySchema.safeParse(data.returnTime)
        : null;

      if (
        hasField(config, "endDate") &&
        parsedStartDate.success &&
        parsedEndDate.success &&
        data.endDate < data.startDate
      ) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "endDate")} tidak boleh sebelum ${fieldLabel(config, "startDate")}.`,
          path: ["endDate"],
        });
      }

      if (parsedDepartureTime && !parsedDepartureTime.success) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "departureTime")} menggunakan format HH:MM.`,
          path: ["departureTime"],
        });
      }

      if (parsedReturnTime && !parsedReturnTime.success) {
        ctx.addIssue({
          code: "custom",
          message: `${fieldLabel(config, "returnTime")} menggunakan format HH:MM.`,
          path: ["returnTime"],
        });
      }

      if (
        parsedStartDate.success &&
        parsedEndDate.success &&
        parsedDepartureTime?.success &&
        parsedReturnTime?.success
      ) {
        if (
          data.startDate === data.endDate &&
          parsedReturnTime.data <= parsedDepartureTime.data
        ) {
          ctx.addIssue({
            code: "custom",
            message: `${fieldLabel(config, "returnTime")} harus setelah ${fieldLabel(config, "departureTime")}.`,
            path: ["returnTime"],
          });
        }

        const latestReturnDate = addDaysToDateOnly(data.startDate, 1);

        if (
          data.endDate > latestReturnDate ||
          (data.endDate === latestReturnDate &&
            parsedReturnTime.data > parsedDepartureTime.data)
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Durasi izin pulang maksimal 1x24 jam setelah jam pulang.",
            path: [
              data.endDate > latestReturnDate ? "endDate" : "returnTime",
            ],
          });
        }
      }

      if (hasField(config, "time")) {
        const start = timeOfDaySchema.safeParse(data.startTime);
        const end = timeOfDaySchema.safeParse(data.endTime);

        if (!start.success) {
          ctx.addIssue({
            code: "custom",
            message: "Jam mulai menggunakan format HH:MM.",
            path: ["startTime"],
          });
        }

        if (!end.success) {
          ctx.addIssue({
            code: "custom",
            message: "Jam selesai menggunakan format HH:MM.",
            path: ["endTime"],
          });
        }

        if (
          start.success &&
          end.success &&
          data.startDate === data.endDate &&
          end.data <= start.data
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Jam selesai harus setelah jam mulai.",
            path: ["endTime"],
          });
        }
      }
    });
}

export const decidePermissionSchema = z
  .object({
    requestId: z.string().min(1),
    decision: z.enum(["APPROVE", "REJECT"]),
    note: z
      .string()
      .trim()
      .max(500, "Catatan maksimal 500 karakter."),
  })
  .superRefine((data, ctx) => {
    if (data.decision === "REJECT" && data.note.length < 3) {
      ctx.addIssue({
        code: "custom",
        message: "Alasan penolakan wajib diisi minimal 3 karakter.",
        path: ["note"],
      });
    }
  });

export const cancelPermissionSchema = z.object({
  requestId: z.string().min(1),
});
