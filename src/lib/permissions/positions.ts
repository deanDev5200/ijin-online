export const STAFF_POSITIONS = [
  "WAKASEK_AKADEMIK",
  "WAKASEK_KESISWAAN",
  "MATTA_PITTA",
  "KEPALA_ASRAMA",
  "STAF_ASRAMA",
  "WALI_KELAS",
  "KEPALA_SEKOLAH",
] as const;

export type StaffPosition = (typeof STAFF_POSITIONS)[number];

export const STAFF_POSITION_LABELS: Record<StaffPosition, string> = {
  WAKASEK_AKADEMIK: "Wakasek Akademik",
  WAKASEK_KESISWAAN: "Wakasek Kesiswaan",
  MATTA_PITTA: "Matta Pitta",
  KEPALA_ASRAMA: "Kepala Asrama",
  STAF_ASRAMA: "Staf Asrama",
  WALI_KELAS: "Wali Kelas",
  KEPALA_SEKOLAH: "Kepala Sekolah",
};

export const STAFF_POSITION_DESCRIPTIONS: Record<StaffPosition, string> = {
  WAKASEK_AKADEMIK:
    "Menyetujui pengajuan izin di tahap terakhir sebagai Wakasek Akademik.",
  WAKASEK_KESISWAAN:
    "Menyetujui pengajuan izin di tahap terakhir sebagai Wakasek Kesiswaan.",
  MATTA_PITTA:
    "Muncul sebagai pilihan Matta Pitta pada jenis izin yang memerlukannya.",
  KEPALA_ASRAMA: "Menyetujui pengajuan pada tahap Kepala Asrama.",
  STAF_ASRAMA: "Menyetujui pengajuan pada tahap Staf Asrama.",
  WALI_KELAS: "Melihat rekap dispensasi kegiatan sekolah untuk kelas tanggung jawab.",
  KEPALA_SEKOLAH: "Jabatan pimpinan sekolah.",
};

export function isStaffPosition(value: unknown): value is StaffPosition {
  return (
    typeof value === "string" &&
    (STAFF_POSITIONS as readonly string[]).includes(value)
  );
}

export function parseStaffPositions(values: unknown[]): StaffPosition[] {
  const positions = values.filter(isStaffPosition);

  return [...new Set(positions)];
}

