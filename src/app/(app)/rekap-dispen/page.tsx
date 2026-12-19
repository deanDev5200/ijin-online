import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  formatDateOnly,
  formatDateRange,
  toDateOnly,
} from "@/lib/permissions/dates";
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

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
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

export default async function DispensationRecapPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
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

  const [requests, params] = await Promise.all([
    prisma.permissionRequest.findMany({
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
    }),
    searchParams,
  ]);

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

      const endDate = student.endedAt
        ? toDateOnly(getTodayInSchool(student.endedAt))
        : request.endDate;
      const endTime = student.endedAt
        ? formatSchoolClock(student.endedAt)
        : request.endTime;

      for (
        let weekStart = getWeekStart(request.startDate);
        weekStart <= endDate;
        weekStart = addDays(weekStart, 7)
      ) {
        const weekEnd = addDays(weekStart, 4);
        const recapStart =
          request.startDate > weekStart ? request.startDate : weekStart;
        const recapEnd = endDate < weekEnd ? endDate : weekEnd;

        if (recapStart > recapEnd) {
          continue;
        }

        const weekKey = weekStart.toISOString().slice(0, 10);
        const classes = weeks.get(weekKey) ?? new Map<string, RecapEntry[]>();
        const entries = classes.get(kelas) ?? [];

        entries.push({
          studentName: student.student.fullName,
          kelas: kelas || "Kelas tidak tersedia",
          purpose: request.purpose,
          place: request.place,
          startDate: recapStart,
          endDate: recapEnd,
          startTime: request.startTime,
          endTime,
        });

        classes.set(kelas, entries);
        weeks.set(weekKey, classes);
      }
    }
  }

  const currentWeekStart = getWeekStart(toDateOnly(getTodayInSchool(new Date())));
  const currentWeekKey = currentWeekStart.toISOString().slice(0, 10);
  const weekKeys = [...new Set([currentWeekKey, ...weeks.keys()])].sort(
    (a, b) => b.localeCompare(a),
  );
  const requestedWeek = Array.isArray(params.week) ? params.week[0] : params.week;
  const selectedWeekKey =
    requestedWeek && weekKeys.includes(requestedWeek)
      ? requestedWeek
      : currentWeekKey;
  const selectedClasses = weeks.get(selectedWeekKey);
  const selectedWeekStart = toDateOnly(selectedWeekKey);
  const selectedWeekEnd = addDays(selectedWeekStart, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekap Dispen Siswa"
        description={
          canSeeAllClasses
            ? "Rekap dispensasi kegiatan sekolah per minggu, hanya hari Senin sampai Jumat."
            : `Rekap dispensasi kegiatan sekolah untuk kelas ${homeroomClass}, hanya hari Senin sampai Jumat.`
        }
      >
        <Badge variant="outline">{weeks.size} minggu tersimpan</Badge>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <label htmlFor="recap-week" className="text-sm font-medium">
              Pilih minggu rekap
            </label>
            <p className="text-xs text-muted-foreground">
              Rekap minggu sebelumnya tetap tersedia di sini.
            </p>
          </div>
          <form method="get" className="flex flex-col gap-2 sm:flex-row">
            <select
              id="recap-week"
              name="week"
              defaultValue={selectedWeekKey}
              className="h-10 min-w-56 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {weekKeys.map((weekKey) => {
                const weekStart = toDateOnly(weekKey);
                const weekEnd = addDays(weekStart, 4);

                return (
                  <option key={weekKey} value={weekKey}>
                    {weekKey === currentWeekKey ? "Minggu ini · " : ""}
                    {formatDateRange(weekStart, weekEnd)}
                  </option>
                );
              })}
            </select>
            <Button type="submit" variant="outline">
              Lihat rekap
            </Button>
          </form>
        </CardContent>
      </Card>

      {!selectedClasses || selectedClasses.size === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {weeks.size === 0 &&
            requests.length > 0 &&
            isHomeroomTeacher &&
            !canSeeAllClasses
              ? `Ada pengajuan dispensasi kegiatan sekolah, tetapi tidak ada yang cocok dengan kelas tanggung jawab ${homeroomClass}. Minta admin memeriksa kelas pada akun Wali Kelas dan profil siswa.`
              : `Belum ada rekap dispensasi kegiatan sekolah untuk minggu ${formatDateRange(selectedWeekStart, selectedWeekEnd)}.`}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-3 text-base">
              <span>
                Minggu {formatDateRange(selectedWeekStart, selectedWeekEnd)}
              </span>
              <Badge variant="secondary">
                {[...selectedClasses.values()].reduce(
                  (total, entries) => total + entries.length,
                  0,
                )}{" "}
                siswa
              </Badge>
            </CardTitle>
            <CardDescription>
              Rekap mencakup hari Senin sampai Jumat. Pengajuan yang melewati
              beberapa minggu tercatat pada setiap hari kerja yang terkait.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {[...selectedClasses.entries()]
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
      )}
    </div>
  );
}
