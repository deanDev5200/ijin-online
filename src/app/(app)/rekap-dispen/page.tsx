import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAppUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import {
  SCHOOL_ACTIVITY_DISPLAY_NAME,
  SCHOOL_ACTIVITY_TYPE_NAMES,
} from "@/lib/permissions/config";
import { formatDateOnly, formatDateRange, toDateOnly } from "@/lib/permissions/dates";
import { getTodayInSchool } from "@/lib/permissions/dispensation";

export const metadata: Metadata = {
  title: "Rekap Dispen Siswa",
};

type RecapEntry = {
  studentName: string;
  kelas: string;
  purpose: string;
  place: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
};

function getWeekStart(date: Date): Date {
  const start = new Date(`${date.toISOString().slice(0, 10)}T00:00:00.000Z`);
  const daysSinceMonday = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysSinceMonday);
  return start;
}

function formatSchoolClock(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function normalizeClass(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\s+/gu, " ")
    .toLocaleLowerCase("id");
}

export default async function DispensationRecapPage() {
  const user = await requireAppUser();
  const isHomeroomTeacher = user.positions.includes("WALI_KELAS");
  const canSeeAllClasses = user.positions.includes("WAKASEK_AKADEMIK");

  if (
    (user.role !== "GURU" && user.role !== "PEGAWAI") ||
    (!isHomeroomTeacher && !canSeeAllClasses)
  ) {
    redirect("/dashboard");
  }

  const staffProfile = isHomeroomTeacher
    ? await prisma.staffProfile.findUnique({
        where: { userId: user.id },
        select: { homeroomClass: true },
      })
    : null;
  const homeroomClass = staffProfile?.homeroomClass?.trim() ?? "";

  if (isHomeroomTeacher && !canSeeAllClasses && !homeroomClass) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Rekap Dispen Siswa"
          description="Rekap mingguan dispensasi kegiatan sekolah."
        />
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            Kelas tanggung jawab belum ditetapkan. Hubungi admin untuk
            melengkapi jabatan Wali Kelas pada akun Anda.
          </CardContent>
        </Card>
      </div>
    );
  }

  const requests = await prisma.permissionRequest.findMany({
    where: {
      status: { in: ["APPROVED", "EXPIRED"] },
      type: { name: { in: [...SCHOOL_ACTIVITY_TYPE_NAMES] } },
    },
    select: {
      purpose: true,
      place: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      students: {
        select: {
          endedAt: true,
          student: {
            select: {
              fullName: true,
              studentProfile: { select: { kelas: true } },
            },
          },
        },
      },
    },
    orderBy: [{ startDate: "desc" }, { startTime: "asc" }],
  });

  const weeks = new Map<string, Map<string, RecapEntry[]>>();

  for (const request of requests) {
    for (const student of request.students) {
      const kelas = student.student.studentProfile?.kelas ?? "";

      if (
        isHomeroomTeacher &&
        !canSeeAllClasses &&
        normalizeClass(kelas) !== normalizeClass(homeroomClass)
      ) {
        continue;
      }

      const weekStart = getWeekStart(request.startDate);
      const weekKey = weekStart.toISOString().slice(0, 10);
      const classes = weeks.get(weekKey) ?? new Map<string, RecapEntry[]>();
      const entries = classes.get(kelas) ?? [];
      const endDate = student.endedAt
        ? toDateOnly(getTodayInSchool(student.endedAt))
        : request.endDate;
      const endTime = student.endedAt
        ? formatSchoolClock(student.endedAt)
        : request.endTime;

      entries.push({
        studentName: student.student.fullName,
        kelas: kelas || "Kelas tidak tersedia",
        purpose: request.purpose,
        place: request.place,
        startDate: request.startDate,
        endDate,
        startTime: request.startTime,
        endTime,
      });

      classes.set(kelas, entries);
      weeks.set(weekKey, classes);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekap Dispen Siswa"
        description={
          canSeeAllClasses
            ? "Rekap mingguan dispensasi kegiatan sekolah, dikelompokkan menurut kelas."
            : `Rekap mingguan dispensasi kegiatan sekolah untuk kelas ${homeroomClass}.`
        }
      >
        <Badge variant="outline">{weeks.size} minggu</Badge>
      </PageHeader>

      {weeks.size === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {requests.length > 0 && isHomeroomTeacher && !canSeeAllClasses
              ? `Ada pengajuan dispensasi kegiatan sekolah, tetapi tidak ada yang cocok dengan kelas tanggung jawab ${homeroomClass}. Minta admin memeriksa kelas pada akun Wali Kelas dan profil siswa.`
              : "Belum ada rekapan dispensasi kegiatan sekolah."}
          </CardContent>
        </Card>
      ) : (
        [...weeks.entries()].map(([weekKey, classes]) => {
          const weekStart = toDateOnly(weekKey);
          const weekEnd = new Date(weekStart);
          weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
          const count = [...classes.values()].reduce(
            (total, entries) => total + entries.length,
            0,
          );

          return (
            <Card key={weekKey}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3 text-base">
                  <span>
                    Minggu {formatDateRange(weekStart, weekEnd)}
                  </span>
                  <Badge variant="secondary">{count} siswa</Badge>
                </CardTitle>
                <CardDescription>
                  Periode Senin sampai Minggu; setiap pengajuan dikelompokkan
                  berdasarkan tanggal mulai dispen.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {[...classes.entries()]
                  .sort(([a], [b]) => a.localeCompare(b, "id"))
                  .map(([kelas, entries]) => (
                    <section key={kelas || "none"} className="space-y-2">
                      {canSeeAllClasses ? (
                        <h3 className="text-sm font-semibold">
                          {kelas || "Kelas tidak tersedia"}
                        </h3>
                      ) : null}
                      <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full min-w-[680px] text-left text-sm">
                          <thead className="bg-muted/50 text-xs text-muted-foreground">
                            <tr>
                              <th className="px-3 py-2 font-medium">Siswa</th>
                              {canSeeAllClasses ? (
                                <th className="px-3 py-2 font-medium">Kelas</th>
                              ) : null}
                              <th className="px-3 py-2 font-medium">Kegiatan</th>
                              <th className="px-3 py-2 font-medium">Tempat</th>
                              <th className="px-3 py-2 font-medium">Tanggal</th>
                              <th className="px-3 py-2 font-medium">Waktu</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {entries.map((entry, index) => (
                              <tr key={`${entry.studentName}-${index}`}>
                                <td className="px-3 py-2 font-medium">
                                  {entry.studentName}
                                </td>
                                {canSeeAllClasses ? (
                                  <td className="px-3 py-2">{entry.kelas}</td>
                                ) : null}
                                <td className="px-3 py-2">
                                  {entry.purpose || SCHOOL_ACTIVITY_DISPLAY_NAME}
                                </td>
                                <td className="px-3 py-2">{entry.place || "—"}</td>
                                <td className="px-3 py-2">
                                  {formatDateOnly(entry.startDate)}
                                  {entry.startDate.getTime() !==
                                  entry.endDate.getTime()
                                    ? ` – ${formatDateOnly(entry.endDate)}`
                                    : ""}
                                </td>
                                <td className="px-3 py-2">
                                  {entry.startTime} – {entry.endTime}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
