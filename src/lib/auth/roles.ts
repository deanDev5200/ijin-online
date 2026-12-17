export const APP_ROLES = [
  "SISWA",
  "GURU",
  "PEGAWAI",
  "ADMIN",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const STAFF_ROLES = [
  "GURU",
  "PEGAWAI",
] as const satisfies readonly AppRole[];

export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  SISWA: "Siswa",
  GURU: "Guru",
  PEGAWAI: "Pegawai",
  ADMIN: "Administrator",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  SISWA: "Mengajukan dan memantau izin asrama",
  GURU: "Tenaga pendidik di lingkungan sekolah",
  PEGAWAI: "Tenaga kependidikan",
  ADMIN: "Mengelola akun dan pengaturan perizinan",
};

export function isAppRole(value: unknown): value is AppRole {
  return (
    typeof value === "string" &&
    (APP_ROLES as readonly string[]).includes(value)
  );
}

export function isStaffRole(role: AppRole): role is StaffRole {
  return (STAFF_ROLES as readonly AppRole[]).includes(role);
}

/** Pilihan peran tenaga pendidik untuk template dan impor Excel. */
export const STAFF_ROLE_OPTIONS = STAFF_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const STAFF_ROLE_ALIASES: Record<string, StaffRole> = {
  pegawai: "PEGAWAI",
  "staff pegawai": "PEGAWAI",
  "staff asrama": "PEGAWAI",
  "staff asrama tambahan": "PEGAWAI",
  "kepala asrama": "PEGAWAI",
  "wakasek kesiswaan": "PEGAWAI",
  pembina: "GURU",
  "pembina / pendamping": "GURU",
  "wakasek akademik": "GURU",
  "wali kelas": "GURU",
  "kepala sekolah": "GURU",
  staff_asrama: "PEGAWAI",
  staff_asrama_tambahan: "PEGAWAI",
  kepala_asrama: "PEGAWAI",
  wakasek_kesiswaan: "PEGAWAI",
  wakasek_akademik: "GURU",
  wali_kelas: "GURU",
};

/** Menerima label jenis akun dan kode jenis akun. */
export function staffRoleFromLabel(value: string): StaffRole | null {
  const normalized = value.trim().toLowerCase();

  return (
    STAFF_ROLE_ALIASES[normalized] ??
    STAFF_ROLES.find(
      (role) =>
        ROLE_LABELS[role].toLowerCase() === normalized ||
        role.toLowerCase() === normalized,
    ) ??
    null
  );
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

const SELF_SERVICE_PREFIXES = ["/request-izin", "/riwayat-request"];
const STAFF_ONLY_PREFIXES = ["/permintaan-izin", "/riwayat-approval"];
const ADMIN_ONLY_PREFIXES = ["/admin"];

/**
 * Optimistic route policy used by the proxy. Server components and server
 * actions still enforce authorization against the database.
 */
export function canRoleAccessPath(role: AppRole, pathname: string): boolean {
  if (ADMIN_ONLY_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return role === "ADMIN";
  }

  if (SELF_SERVICE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return role === "SISWA" || isStaffRole(role);
  }

  if (STAFF_ONLY_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return isStaffRole(role);
  }

  return true;
}
