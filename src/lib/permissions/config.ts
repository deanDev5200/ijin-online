import type { ApprovalRole as DatabaseApprovalRole } from "../../generated/prisma/enums";
import type { StaffPosition } from "./positions";

/**
 * Urutan tetap rantai persetujuan setelah Pembina/Matta Pitta:
 * Staf Asrama -> Kepala Asrama -> Wakasek (Akademik/Kesiswaan).
 */
export const APPROVAL_ROLES = [
  "STAFF_ASRAMA_TAMBAHAN",
  "KEPALA_ASRAMA",
  "WAKASEK_AKADEMIK",
  "WAKASEK_KESISWAAN",
] as const;

export type ApprovalRole = (typeof APPROVAL_ROLES)[number];

export const APPROVAL_ROLE_POSITIONS: Record<ApprovalRole, StaffPosition> = {
  STAFF_ASRAMA_TAMBAHAN: "STAF_ASRAMA",
  KEPALA_ASRAMA: "KEPALA_ASRAMA",
  WAKASEK_AKADEMIK: "WAKASEK_AKADEMIK",
  WAKASEK_KESISWAAN: "WAKASEK_KESISWAAN",
};

export function positionForApprovalRole(
  role: ApprovalRole,
): StaffPosition | null {
  return APPROVAL_ROLE_POSITIONS[role] ?? null;
}

/** Peran persetujuan yang dapat dijalankan pemegang jabatan tertentu. */
export function approvalRolesForPositions(
  positions: readonly StaffPosition[],
): ApprovalRole[] {
  return APPROVAL_ROLES.filter((role) =>
    positions.includes(APPROVAL_ROLE_POSITIONS[role]),
  );
}


export const MENTOR_ROLES = ["PEMBINA", "MATTA_PITTA"] as const;

export type MentorRole = (typeof MENTOR_ROLES)[number];

export const MENTOR_ROLE_LABELS: Record<MentorRole, string> = {
  PEMBINA: "Pembina",
  MATTA_PITTA: "Matta Pitta",
};

export const MENTOR_ROLE_DESCRIPTIONS: Record<MentorRole, string> = {
  PEMBINA:
    "Siswa memilih guru/pegawai yang menjadi Pembina pada pengajuan ini.",
  MATTA_PITTA:
    "Siswa memilih Matta Pitta yang ditentukan admin pada pengajuan ini.",
};

export const PERMISSION_FIELDS = [
  "purpose",
  "place",
  "startDate",
  "endDate",
  "time",
  "departureTime",
  "returnTime",
  "visitorName",
  "phoneUse",
  "additionalNotes",
  "depositItems",
] as const;

export type PermissionField = (typeof PERMISSION_FIELDS)[number];

export const SCHOOL_ACTIVITY_TYPE_NAMES = [
  "Dispensasi Kegiatan Sekolah",
] as const;
export const SCHOOL_ACTIVITY_DISPLAY_NAME = "Dispensasi Kegiatan Sekolah";

/**
 * Jenis izin yang bukan dispensasi kegiatan dan sengaja tidak ditampilkan
 * di menu Monitoring Dispen Siswa.
 */
export const MONITORING_EXCLUDED_TYPE_NAMES = [
  "Izin Penggunaan HP",
  "Kunjungan Keluarga",
  "Titipan Siswa",
] as const;

export const DEFAULT_APPROVAL_ROLES: ApprovalRole[] = [
  "STAFF_ASRAMA_TAMBAHAN",
  "KEPALA_ASRAMA",
  "WAKASEK_AKADEMIK",
];

export const DEFAULT_REQUIRED_FIELDS: PermissionField[] = [
  "purpose",
  "startDate",
  "time",
];

export const APPROVAL_ROLE_LABELS: Record<ApprovalRole, string> = {
  STAFF_ASRAMA_TAMBAHAN: "Staff Asrama",
  KEPALA_ASRAMA: "Kepala Asrama",
  WAKASEK_AKADEMIK: "Wakasek Akademik",
  WAKASEK_KESISWAAN: "Wakasek Kesiswaan",
};

export const APPROVAL_ROLE_DESCRIPTIONS: Record<ApprovalRole, string> = {
  STAFF_ASRAMA_TAMBAHAN:
    "Staf asrama yang berwenang memberikan keputusan pada tahap ini.",
  KEPALA_ASRAMA: "Memberikan keputusan persetujuan pengajuan asrama.",
  WAKASEK_AKADEMIK: "Memberikan keputusan persetujuan dari bagian akademik.",
  WAKASEK_KESISWAAN: "Memberikan keputusan persetujuan dari bagian kesiswaan.",
};

export const FIELD_LABELS: Record<PermissionField, string> = {
  purpose: "Keperluan / tujuan",
  place: "Tempat",
  startDate: "Hari / tanggal",
  endDate: "Tanggal selesai",
  time: "Waktu",
  departureTime: "Jam pulang",
  returnTime: "Jam kedatangan",
  visitorName: "Yang datang",
  phoneUse: "Keperluan penggunaan HP",
  additionalNotes: "Catatan tambahan",
  depositItems: "Daftar barang titipan (1-10)",
};

export type PermissionTypeConfig = {
  approvalRoles: ApprovalRole[];
  mentorRole: MentorRole;
  requiredFields: PermissionField[];
  fieldLabels: Partial<Record<PermissionField, string>>;
  approvalLabels: Partial<Record<ApprovalRole, string>>;
  formGuide: string | null;
};

export type PermissionTypeConfigRow = {
  approvalRoles: string | null;
  mentorRole: string | null;
  requiredFields: string | null;
  fieldLabels: string | null;
  approvalLabels: string | null;
  formGuide: string | null;
};

function parseJson(value: string | null | undefined): unknown {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function parseApprovalRoles(
  value: string | null | undefined,
): ApprovalRole[] {
  const parsed = parseJson(value);

  if (!Array.isArray(parsed)) {
    return [...DEFAULT_APPROVAL_ROLES];
  }

  const roles = parsed.filter(
    (role): role is ApprovalRole =>
      typeof role === "string" && APPROVAL_ROLES.includes(role as ApprovalRole),
  );

  // Always return the fixed chain order even if the stored JSON has another
  // order: Staf Asrama -> Kepala Asrama -> Wakasek.
  const uniqueRoles = APPROVAL_ROLES.filter((role) => roles.includes(role));

  return uniqueRoles.length > 0 ? uniqueRoles : [...DEFAULT_APPROVAL_ROLES];
}

export function parseMentorRole(
  value: string | null | undefined,
): MentorRole {
  return value === "MATTA_PITTA" ? "MATTA_PITTA" : "PEMBINA";
}

export function parseRequiredFields(
  value: string | null | undefined,
): PermissionField[] {
  const parsed = parseJson(value);

  if (!Array.isArray(parsed)) {
    return [...DEFAULT_REQUIRED_FIELDS];
  }

  const fields = parsed.filter(
    (field): field is PermissionField =>
      typeof field === "string" &&
      PERMISSION_FIELDS.includes(field as PermissionField),
  );

  return fields.length > 0
    ? [...new Set(fields)]
    : [...DEFAULT_REQUIRED_FIELDS];
}

export function parseLabelMap<T extends string>(
  value: string | null | undefined,
  allowedKeys: readonly T[],
): Partial<Record<T, string>> {
  const parsed = parseJson(value);

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }

  const result: Partial<Record<T, string>> = {};

  for (const key of allowedKeys) {
    const entry = (parsed as Record<string, unknown>)[key];

    if (typeof entry === "string" && entry.trim()) {
      result[key] = entry.trim();
    }
  }

  return result;
}

export function getPermissionTypeConfig(
  type: PermissionTypeConfigRow,
): PermissionTypeConfig {
  return {
    approvalRoles: parseApprovalRoles(type.approvalRoles),
    mentorRole: parseMentorRole(type.mentorRole),
    requiredFields: parseRequiredFields(type.requiredFields),
    fieldLabels: parseLabelMap(type.fieldLabels, PERMISSION_FIELDS),
    approvalLabels: parseLabelMap(type.approvalLabels, APPROVAL_ROLES),
    formGuide: type.formGuide?.trim() || null,
  };
}

export function hasField(
  config: PermissionTypeConfig,
  field: PermissionField,
): boolean {
  return config.requiredFields.includes(field);
}

/**
 * Visitors and deposit forms list only the requester, so the additional-student
 * picker is hidden and ignored by the server action for these types.
 */
export function requiresSingleStudent(config: PermissionTypeConfig): boolean {
  return (
    hasField(config, "visitorName") ||
    hasField(config, "depositItems") ||
    hasField(config, "departureTime") ||
    hasField(config, "returnTime")
  );
}

export function fieldLabel(
  config: PermissionTypeConfig,
  field: PermissionField,
): string {
  return config.fieldLabels[field] ?? FIELD_LABELS[field];
}

export function approvalLabelForRole(role: string): string {
  return isApprovalRole(role) ? APPROVAL_ROLE_LABELS[role] : "Penyetuju izin";
}

/** Approver labels are fixed, so admin-managed custom labels are ignored. */
export function approvalLabel(
  _config: PermissionTypeConfig,
  role: ApprovalRole,
): string {
  return approvalLabelForRole(role);
}

export function isApprovalRole(role: string): role is ApprovalRole {
  return APPROVAL_ROLES.includes(role as ApprovalRole);
}

export function serializeConfig(config: PermissionTypeConfig) {
  return {
    approvalRoles: JSON.stringify(config.approvalRoles),
    mentorRole: config.mentorRole,
    requiredFields: JSON.stringify(config.requiredFields),
    fieldLabels: JSON.stringify(config.fieldLabels),
    approvalLabels: JSON.stringify({}),
    formGuide: config.formGuide,
  };
}

type PdfPermissionType = {
  name: string;
  description: string;
  sortOrder: number;
  config: PermissionTypeConfig;
};

/**
 * Defaults follow the fields and signatories in Formulir Ijin Asrama.pdf.
 * Administrators can change every value from /admin/pengaturan-perizinan.
 */
export const PDF_PERMISSION_TYPES: PdfPermissionType[] = [
  {
    name: "Dispensasi Kegiatan Asrama",
    description:
      "Dispensasi mengikuti kegiatan akademik atau non-akademik di luar rutinitas asrama.",
    sortOrder: 0,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "MATTA_PITTA",
      requiredFields: ["purpose", "startDate", "time", "place"],
      fieldLabels: {
        purpose: "Untuk (nama kegiatan)",
        startDate: "Hari / tanggal",
        time: "Waktu",
        place: "Tempat",
      },
      approvalLabels: {},
      formGuide:
        "Isi daftar siswa, Untuk, Hari/tanggal, Waktu, dan Tempat. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
  {
    name: "Kunjungan Keluarga",
    description:
      "Izin menerima kunjungan keluarga untuk keperluan pribadi dan pemulihan psikologis siswa.",
    sortOrder: 10,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "MATTA_PITTA",
      requiredFields: ["purpose", "startDate", "visitorName"],
      fieldLabels: {
        visitorName: "Yang datang",
        startDate: "Hari / tanggal",
        purpose: "Keperluan",
      },
      approvalLabels: {},
      formGuide:
        "Isi Nama, Grha, Hari/Tanggal, Yang Datang, dan Keperluan. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
  {
    name: "Izin Keluar Asrama",
    description:
      "Izin keluar asrama atau sekolah untuk kegiatan pengembangan diri siswa.",
    sortOrder: 20,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "PEMBINA",
      requiredFields: ["purpose", "startDate", "time", "place"],
      fieldLabels: {
        purpose: "Untuk",
        startDate: "Hari / tanggal",
        time: "Waktu",
        place: "Tempat",
      },
      approvalLabels: {},
      formGuide:
        "Isi daftar siswa, Untuk, Hari/tgl, Waktu, dan Tempat. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
  {
    name: "Izin Penggunaan HP",
    description:
      "Izin mengambil dan menggunakan HP untuk keperluan yang dinyatakan siswa.",
    sortOrder: 30,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "PEMBINA",
      requiredFields: ["phoneUse", "startDate", "time"],
      fieldLabels: {
        phoneUse: "Mengambil HP dan memanfaatkan untuk",
        startDate: "Hari / tanggal",
        time: "Waktu",
      },
      approvalLabels: {},
      formGuide:
        "Isi daftar siswa, keperluan Mengambil HP dan memanfaatkan untuk, Hari/tgl, serta Waktu. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
  {
    name: "Izin Pulang",
    description:
      "Izin pulang ke rumah dengan tanggal kepulangan dan tanggal kedatangan kembali.",
    sortOrder: 40,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "MATTA_PITTA",
      requiredFields: [
        "purpose",
        "startDate",
        "endDate",
        "departureTime",
        "returnTime",
      ],
      fieldLabels: {
        startDate: "Hari / tanggal kepulangan",
        endDate: "Hari / tanggal kedatangan",
        purpose: "Alasan / keperluan",
        departureTime: "Jam pulang",
        returnTime: "Jam kedatangan",
      },
      approvalLabels: {},
      formGuide:
        "Isi Nama, Kelas, Grha, Hari/Tanggal Kepulangan, Jam Pulang, Hari/Tanggal Kedatangan, Jam Kedatangan, dan Alasan/Keperluan. Pengajuan dapat diajukan paling lambat 1 hari sebelum akan melakukan dispensasi. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
  {
    name: "Titipan Siswa",
    description:
      "Titipan makanan, minuman, barang, uang, atau obat untuk siswa di asrama.",
    sortOrder: 50,
    config: {
      approvalRoles: [...DEFAULT_APPROVAL_ROLES],
      mentorRole: "MATTA_PITTA",
      requiredFields: ["depositItems"],
      fieldLabels: {
        depositItems: "Daftar barang titipan (1-10)",
      },
      approvalLabels: {},
      formGuide:
        "Isi daftar barang 1-10 dengan nama, jumlah, satuan, dan keterangan. Titipan makanan/minuman maksimal sekali per minggu per siswa per grha; uang dan obat wajib dicantumkan pada keterangan. Persetujuan berurutan: Staf Asrama, Kepala Asrama, lalu Wakasek.",
    },
  },
];

export function isApprovalRoleList(value: unknown): value is ApprovalRole[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= APPROVAL_ROLES.length &&
    value.every(isApprovalRole) &&
    new Set(value).size === value.length
  );
}

export function isPermissionFieldList(value: unknown): value is PermissionField[] {
  if (!Array.isArray(value) || value.length === 0) {
    return false;
  }

  return value.every(
    (field) =>
      typeof field === "string" &&
      PERMISSION_FIELDS.includes(field as PermissionField),
  );
}

export function pendingStatusForRole(role: DatabaseApprovalRole):
  | "PENDING_MENTOR"
  | "PENDING_DORM_STAFF"
  | "PENDING_DORM_HEAD"
  | "PENDING_WAKASEK"
  | null {
  if (role === "PEMBINA") {
    return "PENDING_MENTOR";
  }

  if (role === "STAFF_ASRAMA_TAMBAHAN") {
    return "PENDING_DORM_STAFF";
  }

  if (role === "KEPALA_ASRAMA") {
    return "PENDING_DORM_HEAD";
  }

  if (role === "WAKASEK_KESISWAAN" || role === "WAKASEK_AKADEMIK") {
    return "PENDING_WAKASEK";
  }

  return null;
}
