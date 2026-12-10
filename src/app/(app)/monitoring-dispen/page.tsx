import type { Metadata } from "next";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Inbox,
  MonitorActivity,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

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
import { requireAppUser } from "@/lib/auth/guards";
import { isStaffRole, type AppRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";
import { addDaysToDateOnly, toDateOnly } from "@/lib/permissions/dates";
import {
  getDispensationPhase,
  getSchoolDateTime,
  getTodayInSchool,
  type DispensationEntry,
  type DispensationPhase,
} from "@/lib/permissions/dispensation";
import { getDatabaseNow } from "@/lib/permissions/time";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Monitoring Dispen Siswa",
};

type PhaseGroup = Record<DispensationPhase, DispensationEntry[]>;

type Stat = {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: string;
};

function canMonitor(role: AppRole): boolean {
  return role === "ADMIN" || isStaffRole(role);
}

function canSeeAll(role: AppRole): boolean {
  return role === "ADMIN" || role === "KEPALA_ASRAMA";
}

function flattenEntries(
  requests: Awaited<ReturnType<typeof loadRequests>>,
): DispensationEntry[] {
  return requests.flatMap((request) => {
    const start = getSchoolDateTime(request.startDate, request.startTime);
    const end = getSchoolDateTime(request.endDate, request.endTime);

    return request.students.map(({ student, isRequester }) => ({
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
      endDate: request.endDate,
      startTime: request.startTime,
      endTime: request.endTime,
      start,
      end,
      requesterName: request.requester.fullName,
      isRequester,
      status: request.status,
    }));
  });
}

function loadRequests(windowStart: Date, userId: string, seeAll: boolean) {
  return prisma.permissionRequest.findMany({
    where: {
      status: { in: ["APPROVED", "EXPIRED"] },
      endDate: { gte: windowStart },
      ...(seeAll
        ? {}
        : {
            approvals: {
              some: {
                approverId: userId,
                status: { in: ["APPROVED", "REJECTED"] },
              },
            },
          }),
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
      requester: {
        select: { fullName: true },
      },
      type: {
        select: { name: true },
      },
      students: {
        select: {
          isRequester: true,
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
    orderBy: [{ startDate: "asc" }, { startTime: "asc" }],
  });
}

function groupEntries(
  entries: DispensationEntry[],
  now: Date,
): PhaseGroup {
  const groups: PhaseGroup = { active: [], upcoming: [], done: [] };

  for (const entry of entries) {
    groups[getDispensationPhase(entry.start, entry.end, now)].push(entry);
  }

  groups.active.sort((a, b) => a.end.getTime() - b.end.getTime());
  groups.upcoming.sort((a, b) => a.start.getTime() - b.start.getTime());
  groups.done.sort((a, b) => b.end.getTime() - a.end.getTime());

  return groups;
}

function MonitorSection({
  title,
  description,
  icon: Icon,
  tone,
  entries,
  now,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  tone: string;
  entries: DispensationEntry[];
  now: Date;
}) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
            tone,
          )}
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold tracking-tight">{title}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {description}
          </p>
        </div>
        <Badge variant="outline" className="shrink-0">
          {entries.length} siswa
        </Badge>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {entries.map((entry) => (
          <DispensationCard key={entry.key} entry={entry} now={now} />
        ))}
      </div>
    </section>
  );
}

export default async function MonitoringDispenPage() {
  const user = await requireAppUser();
  if (!canMonitor(user.role)) {
    redirect("/dashboard");
  }

  const seeAll = canSeeAll(user.role);
  const now = await getDatabaseNow();
  const today = getTodayInSchool(now);
  const windowStart = toDateOnly(addDaysToDateOnly(today, -7));
  const requests = await loadRequests(windowStart, user.id, seeAll);
  const entries = flattenEntries(requests);
  const groups = groupEntries(entries, now);

  const stats: Stat[] = [
    {
      label: "Sedang Dispen",
      value: groups.active.length,
      hint: "Siswa yang sedang menjalani dispen",
      icon: Activity,
      tone: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300",
    },
    {
      label: "Akan Dispen",
      value: groups.upcoming.length,
      hint: "Dispen yang dijadwalkan berikutnya",
      icon: CalendarClock,
      tone: "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-300",
    },
    {
      label: "Sudah Selesai",
      value: groups.done.length,
      hint: "Dispen dalam 7 hari terakhir",
      icon: CheckCircle2,
      tone: "bg-slate-500/10 text-slate-500 ring-slate-500/20 dark:text-slate-300",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Dispen Siswa"
        description={
          seeAll
            ? "Pantau kapan siswa mulai dispen dan kapan masa dispensenya berakhir, lengkap dengan sisa waktu yang berjalan."
            : "Pantau siswa pada pengajuan dispen yang Anda setujui, lengkap dengan waktu mulai dan berakhir."
        }
      >
        <Badge variant="secondary" className="h-7 gap-1.5 px-3">
          <MonitorActivity className="size-3.5" />
          {groups.active.length} sedang dispen
        </Badge>
        <LiveClock initialNow={now.toISOString()} />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="dashboard-stat-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-blue-900/70 dark:text-blue-100/70">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-blue-950 tabular-nums dark:text-blue-50">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stat.hint}
                  </p>
                </div>
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                    stat.tone,
                  )}
                >
                  <stat.icon className="size-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {entries.length === 0 ? (
        <Card className="bg-linear-to-b from-primary/[0.04] to-card">
          <CardContent className="relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-16 text-center">
            <div
              className="pointer-events-none absolute -top-10 left-1/2 size-36 -translate-x-1/2 rounded-full border border-primary/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -top-4 left-1/2 size-24 -translate-x-1/2 rounded-full bg-primary/[0.06]"
              aria-hidden="true"
            />
            <div className="relative flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_12px_24px_-14px_rgba(29,78,216,0.9)] ring-8 ring-blue-500/10">
              <Inbox className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">Belum ada dispen siswa</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {seeAll
                  ? "Dispen yang telah disetujui akan muncul di sini beserta waktu mulai dan waktu berakhirnya."
                  : "Dispen yang Anda setujui akan muncul di sini. Anda hanya melihat pengajuan yang pernah Anda beri keputusan."}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <MonitorSection
            title="Sedang Dispen"
            description="Siswa yang saat ini sedang menjalani dispen."
            icon={Activity}
            tone="bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300"
            entries={groups.active}
            now={now}
          />
          <MonitorSection
            title="Akan Dispen"
            description="Dispen yang sudah disetujui dan akan segera berjalan."
            icon={CalendarClock}
            tone="bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-300"
            entries={groups.upcoming}
            now={now}
          />
          <MonitorSection
            title="Sudah Selesai"
            description="Dispen yang berakhir dalam 7 hari terakhir."
            icon={CheckCircle2}
            tone="bg-slate-500/10 text-slate-500 ring-slate-500/20 dark:text-slate-300"
            entries={groups.done}
            now={now}
          />
        </div>
      )}

      <Card className="border-blue-200/60 bg-blue-50/40 dark:border-blue-400/15 dark:bg-blue-500/5">
        <CardHeader className="grid-cols-[auto_1fr] items-center gap-3 py-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/15 dark:text-blue-300">
            <UsersRound className="size-4" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-sm">
              {entries.length} siswa dipantau
            </CardTitle>
            <CardDescription className="text-xs">
              {seeAll
                ? "Data berasal dari pengajuan izin yang telah disetujui. Halaman ini menampilkan waktu dispen, bukan detail pribadi pengajuan."
                : "Anda hanya melihat pengajuan yang pernah Anda beri persetujuan/keputusan."}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
