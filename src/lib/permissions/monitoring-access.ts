import type { AppRole } from "@/lib/auth/roles";

type MonitoringUser = {
  role: AppRole;
  positions: readonly unknown[];
};

/**
 * Setiap guru dan pegawai dapat memantau seluruh siswa yang sedang dispen.
 * Akses tidak dibatasi oleh penyetuju yang memproses pengajuan tersebut.
 */
export function canAccessDispensationMonitoring(user: MonitoringUser): boolean {
  return (
    user.role === "ADMIN" ||
    user.role === "GURU" ||
    user.role === "PEGAWAI"
  );
}
