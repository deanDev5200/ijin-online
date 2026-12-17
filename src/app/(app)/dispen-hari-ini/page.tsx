import type { Metadata } from "next";
import { CalendarCheck2, Inbox, UsersRound } from "lucide-react";

import { LiveClock } from "@/components/live-clock";
import { PageHeader } from "@/components/page-header";
import { DispensationCard } from "@/components/permission/dispensation-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { redirect } from "next/navigation";
import { requireAppUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import {
  getDispensationPhase,
  getSchoolDateTime,
  getTodayInSchool,
  type DispensationEntry,
} from "@/lib/permissions/dispensation";
import { getCurrentTime } from "@/lib/permissions/time";
import { toDateOnly } from "@/lib/permissions/dates";
import {
  SCHOOL_ACTIVITY_DISPLAY_NAME,
  SCHOOL_ACTIVITY_TYPE_NAMES,
} from "@/lib/permissions/config";

export const metadata: Metadata = {
  title: "Dispen Hari Ini",
};

export default async function TodayDispensationPage() {
  const user = await requireAppUser();

  if (user.role !== "ADMIN" && !user.positions.includes("WALI_KELAS")) {
    redirect("/dashboard");
  }

  const now = getCurrentTime();
  const today = getTodayInSchool(now);
  const todayDate = toDateOnly(today);

  const requests = await prisma.permissionRequest.findMany({
    where: {
      status: "APPROVED",
      startDate: { lte: todayDate },
      endDate: { gte: todayDate },
      type: { name: { in: [...SCHOOL_ACTIVITY_TYPE_NAMES] } },
    },
    select: {
      id: true,
      purpose: true,
      place: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      status: true,
      requester: { select: { fullName: true } },
      type: { select: { name: true } },
      students: {
        select: {
          isRequester: true,
          endedAt: true,
          student: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
              studentProfile: {
                select: { nis: true, kelas: true, grha: true },
              },
            },
          },
        },
      },
    },
    orderBy: [{ startTime: "asc" }, { endTime: "asc" }],
  });

  const entries: DispensationEntry[] = requests.flatMap((request) => {
    const start = getSchoolDateTime(request.startDate, request.startTime);
    const plannedEnd = getSchoolDateTime(request.endDate, request.endTime);
    return request.students.map(({ student, isRequester, endedAt }) => {
      const end = endedAt ?? plannedEnd;
      const endDate = endedAt
        ? toDateOnly(getTodayInSchool(endedAt))
        : request.endDate;
      const endTime = endedAt
        ? new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Makassar",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          }).format(endedAt)
        : request.endTime;

      return {
      key: `${request.id}:${student.id}`,
      requestId: request.id,
      studentId: student.id,
      studentName: student.fullName,
      avatarUrl: student.avatarUrl,
      nis: student.studentProfile?.nis ?? null,
      kelas: student.studentProfile?.kelas ?? null,
      grha: student.studentProfile?.grha ?? null,
      typeName: request.type.name,
      purpose: request.purpose,
      place: request.place,
      startDate: request.startDate,
      endDate,
      startTime: request.startTime,
      endTime,
      start,
      end,
      requesterName: request.requester.fullName,
      isRequester,
      status: request.status,
      };
    });
  });

  const active = entries.filter(
    (entry) => getDispensationPhase(entry.start, entry.end, now) === "active",
  );
  const upcoming = entries.filter(
    (entry) => getDispensationPhase(entry.start, entry.end, now) === "upcoming",
  );
  const done = entries.filter(
    (entry) => getDispensationPhase(entry.start, entry.end, now) === "done",
  );

  const groups = [
    { title: "Sedang Dispen", items: active },
    { title: "Akan Dispen", items: upcoming },
    { title: "Sudah Selesai", items: done },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispen Hari Ini"
        description={`Daftar siswa yang dispen hari ini untuk ${SCHOOL_ACTIVITY_DISPLAY_NAME.toLowerCase()}.`}
      >
        <Badge variant="secondary" className="h-7 gap-1.5 px-3">
          <CalendarCheck2 className="size-3.5" />
          {entries.length} siswa
        </Badge>
        <LiveClock initialNow={now.toISOString()} />
      </PageHeader>

      {entries.length === 0 ? (
        <Card className="bg-linear-to-b from-primary/[0.04] to-card">
          <CardContent className="relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-16 text-center">
            <div className="pointer-events-none absolute -top-10 left-1/2 size-36 -translate-x-1/2 rounded-full border border-primary/10" aria-hidden="true" />
            <div className="pointer-events-none absolute -top-4 left-1/2 size-24 -translate-x-1/2 rounded-full bg-primary/[0.06]" aria-hidden="true" />
            <div className="relative flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_12px_24px_-14px_rgba(29,78,216,0.9)] ring-8 ring-blue-500/10">
              <Inbox className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">Tidak ada dispen kegiatan sekolah hari ini</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Halaman ini hanya menampilkan dispensasi kegiatan sekolah yang berlaku hari ini.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.title} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold tracking-tight">{group.title}</h3>
                <Badge variant="outline" className="shrink-0">{group.items.length} siswa</Badge>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {group.items.map((entry) => (
                  <DispensationCard key={entry.key} entry={entry} now={now} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Card className="border-blue-200/60 bg-blue-50/40 dark:border-blue-400/15 dark:bg-blue-500/5">
        <CardHeader className="grid-cols-[auto_1fr] items-center gap-3 py-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/15 dark:text-blue-300">
            <UsersRound className="size-4" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-sm">{entries.length} siswa dispen hari ini</CardTitle>
            <CardDescription className="text-xs">
              Hanya menampilkan dispensasi kegiatan sekolah. Dispensasi jenis lain tidak ditampilkan.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
