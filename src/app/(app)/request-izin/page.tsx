import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/auth/guards";
import { ROLE_LABELS, STAFF_ROLES } from "@/lib/auth/roles";
import { getTodayInJakarta } from "@/lib/permissions/dates";
import { prisma } from "@/lib/db";
import {
  getActivePermissionTypes,
  getPermissionSettings,
} from "@/lib/permissions/settings";

import { PermissionRequestForm } from "./request-form";

export const metadata: Metadata = {
  title: "Ajukan Izin",
};

export default async function RequestPermissionPage() {
  const user = await requireRole("SISWA", ...STAFF_ROLES);
  const isStaff = user.role !== "SISWA";

  const [types, settings] = await Promise.all([
    getActivePermissionTypes(),
    getPermissionSettings(),
  ]);

  const studentUsers = isStaff
    ? []
    : await prisma.user.findMany({
        where: {
          role: "SISWA",
          isActive: true,
          id: { not: user.id },
        },
        orderBy: { fullName: "asc" },
        select: {
          id: true,
          fullName: true,
          studentProfile: {
            select: {
              nis: true,
              kelas: true,
              grha: true,
            },
          },
        },
      });

  const mentorUsers = isStaff
    ? []
    : await prisma.user.findMany({
        where: {
          isActive: true,
          role: { notIn: ["SISWA", "ADMIN"] },
        },
        orderBy: { fullName: "asc" },
        select: {
          id: true,
          fullName: true,
          role: true,
          positions: {
            select: { position: true },
          },
        },
      });

  const students = studentUsers.map((student) => ({
    id: student.id,
    fullName: student.fullName,
    nis: student.studentProfile?.nis ?? null,
    kelas: student.studentProfile?.kelas ?? null,
    grha: student.studentProfile?.grha ?? null,
  }));

  const mentors = mentorUsers.map((mentor) => ({
    id: mentor.id,
    fullName: mentor.fullName,
    role: mentor.role,
    positions: mentor.positions.map((entry) => entry.position),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajukan Izin"
        description={
          isStaff
            ? "Ajukan dispensasi untuk diri Anda. Pengajuan tenaga kependidikan langsung diteruskan ke Staf Asrama tanpa tahap Pembina."
            : "Buat pengajuan sesuai formulir jenis izin. Kolom isian menyesuaikan jenis izin yang Anda pilih, lalu pengajuan tinggal menunggu penyetuju."
        }
      />

      <PermissionRequestForm
        requester={{
          id: user.id,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
          role: user.role,
          roleLabel: ROLE_LABELS[user.role],
          nip: user.nip,
          nis: user.nis,
          kelas: user.kelas,
          grha: user.grha,
        }}
        students={students}
        mentors={mentors}
        types={types}
        settings={{
          minLeadDays: settings.minLeadDays,
          maxRangeDays: settings.maxRangeDays,
          defaultStartTime: settings.defaultStartTime,
          defaultEndTime: settings.defaultEndTime,
        }}
        today={getTodayInJakarta()}
      />
    </div>
  );
}
