import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/auth/guards";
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
  const user = await requireRole("SISWA");

  const [studentUsers, mentorUsers, types, settings] = await Promise.all([
    prisma.user.findMany({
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
    }),
    prisma.user.findMany({
      where: {
        isActive: true,
        role: { not: "SISWA" },
        OR: [
          { role: { in: ["GURU", "STAFF_ASRAMA", "PEMBINA", "STAFF_ASRAMA_TAMBAHAN"] } },
          { staffProfile: { is: { canBeMentor: true } } },
          { staffProfile: { is: { position: { is: { name: { equals: "Matta Pitta", mode: "insensitive" } } } } } },
        ],
      },
      orderBy: { fullName: "asc" },
      select: {
        id: true,
        fullName: true,
        role: true,
        staffProfile: {
          select: {
            position: { select: { name: true } },
          },
        },
      },
    }),
    getActivePermissionTypes(),
    getPermissionSettings(),
  ]);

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
    positionName: mentor.staffProfile?.position?.name ?? null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajukan Izin"
        description="Buat pengajuan sesuai formulir jenis izin. Kolom isian menyesuaikan jenis izin yang Anda pilih, lalu pengajuan tinggal menunggu penyetuju."
      />

      <PermissionRequestForm
        requester={{
          id: user.id,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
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
