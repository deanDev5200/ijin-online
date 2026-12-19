import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, MonitorActivity, Search, UsersRound, X } from "lucide-react";

import { LiveClock } from "@/components/live-clock";
import { PageHeader } from "@/components/page-header";
import { DispensationCard } from "@/components/permission/dispensation-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireAppUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { MONITORING_EXCLUDED_TYPE_NAMES } from "@/lib/permissions/config";
import { toDateOnly } from "@/lib/permissions/dates";
import {
  getDispensationPhase,
  getSchoolDateTime,
  getTodayInSchool,
  type DispensationEntry,
} from "@/lib/permissions/dispensation";
import { canAccessDispensationMonitoring } from "@/lib/permissions/monitoring-access";
import { getCurrentTime } from "@/lib/permissions/time";
import { cn } from "@/lib/utils";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Monitoring Dispen Siswa",
};

type ActiveTypeGroup = {
  id: string;
  name: string;
  sortOrder: number;
  entries: DispensationEntry[];
};

function loadRequests(today: Date) {
  return prisma.permissionRequest.findMany({
    where: {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today },
      type: {
        name: { notIn: [...MONITORING_EXCLUDED_TYPE_NAMES] },
      },
      students: { some: { endedAt: null } },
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
        select: { id: true, name: true, sortOrder: true },
      },
      students: {
        where: { endedAt: null },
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

function getActiveTypeGroups(
  requests: Awaited<ReturnType<typeof loadRequests>>,
  now: Date,
): ActiveTypeGroup[] {
  const groups = new Map<string, ActiveTypeGroup>();

  for (const request of requests) {
    const start = getSchoolDateTime(request.startDate, request.startTime);
    const end = getSchoolDateTime(request.endDate, request.endTime);

    if (getDispensationPhase(start, end, now) !== "active") {
      continue;
    }

    const entries = request.students.map(({ student, isRequester }) => ({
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

    const group = groups.get(request.type.id);
    if (group) {
      group.entries.push(...entries);
    } else {
      groups.set(request.type.id, {
        id: request.type.id,
        name: request.type.name,
        sortOrder: request.type.sortOrder,
        entries,
      });
    }
  }

  return [...groups.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "id"),
  );
}

export default async function MonitoringDispenPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[]; q?: string | string[] }>;
}) {
  const user = await requireAppUser();
  if (!canAccessDispensationMonitoring(user)) {
    redirect("/dashboard");
  }

  const now = getCurrentTime();
  const today = toDateOnly(getTodayInSchool(now));
  const requests = await loadRequests(today);
  const activeTypes = getActiveTypeGroups(requests, now);
  const params = await searchParams;
  const selectedTypeId = Array.isArray(params.type)
    ? params.type[0]
    : params.type;
  const searchQueryRaw = Array.isArray(params.q) ? params.q[0] : params.q;
  const searchQuery = (searchQueryRaw ?? "").trim();
  const normalizedQuery = searchQuery.toLocaleLowerCase("id");
  const selectedType =
    activeTypes.find((type) => type.id === selectedTypeId) ?? activeTypes[0];
  const visibleEntries = selectedType
    ? selectedType.entries.filter((entry) => {
        if (!normalizedQuery) return true;
        const haystack = [
          entry.studentName,
          entry.kelas ?? "",
          entry.nis ?? "",
          entry.grha ?? "",
          entry.purpose,
          entry.place ?? "",
        ]
          .join(" ")
          .toLocaleLowerCase("id");
        return haystack.includes(normalizedQuery);
      })
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Dispen Siswa"
        description="Pantau semua siswa yang sedang dispen secara real-time. Izin penggunaan HP, kunjungan keluarga, dan titipan tidak termasuk dalam monitoring."
      >
        {selectedType ? (
          <Badge variant="secondary" className="h-7 gap-1.5 px-3">
            <MonitorActivity className="size-3.5" />
            {selectedType.entries.length} siswa sedang dispen
          </Badge>
        ) : null}
        <LiveClock initialNow={now.toISOString()} />
      </PageHeader>

      {activeTypes.length === 0 ? (
        <Card className="bg-linear-to-b from-primary/[0.04] to-card">
          <CardContent className="relative flex flex-col items-center justify-center gap-3 overflow-hidden px-6 py-16 text-center">
            <div className="pointer-events-none absolute -top-10 left-1/2 size-36 -translate-x-1/2 rounded-full border border-primary/10" aria-hidden="true" />
            <div className="pointer-events-none absolute -top-4 left-1/2 size-24 -translate-x-1/2 rounded-full bg-primary/[0.06]" aria-hidden="true" />
            <div className="relative flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-700 to-indigo-700 text-white shadow-[0_12px_24px_-14px_rgba(29,78,216,0.9)] ring-8 ring-blue-500/10">
              <Inbox className="size-6" />
            </div>
            <div className="relative">
              <p className="text-sm font-medium">Tidak ada dispensasi yang sedang berjalan</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Jenis izin akan muncul di sini saat ada siswa yang sedang menjalani dispensasi.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-blue-200/60 bg-card/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Filter Monitoring</CardTitle>
              <CardDescription>
                Pilih jenis dispen, lalu cari nama siswa, kelas, NIS, atau tujuan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action="/monitoring-dispen" className="flex flex-col gap-2 sm:flex-row">
                {selectedType ? <input type="hidden" name="type" value={selectedType.id} /> : null}
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    name="q"
                    defaultValue={searchQuery}
                    placeholder="Cari siswa yang sedang dispen..."
                    className="h-11 pl-9"
                    aria-label="Cari siswa yang sedang dispen"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="h-11 px-5">Cari</Button>
                  {searchQuery ? (
                    <Button asChild type="button" variant="outline" className="h-11">
                      <Link href={selectedType ? `/monitoring-dispen?type=${encodeURIComponent(selectedType.id)}` : "/monitoring-dispen"}>
                        <X className="size-4" />
                        Reset
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </form>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Jenis dispen aktif
                </p>
                <nav
                  aria-label="Jenis izin yang sedang berjalan"
                  className="history-filter-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                  {activeTypes.map((type) => {
                    const href = `/monitoring-dispen?type=${encodeURIComponent(type.id)}${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ""}`;
                    const active = selectedType?.id === type.id;
                    return (
                      <Link
                        key={type.id}
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                          active
                            ? "border-blue-700 bg-linear-to-r from-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-700/20"
                            : "border-blue-300/70 bg-blue-50/80 text-blue-800 hover:border-blue-400 hover:bg-blue-100",
                        )}
                      >
                        {type.name}
                        <Badge
                          variant="secondary"
                          className={cn(
                            "h-5 px-1.5 text-[10px]",
                            active && "border-white/20 bg-white/15 text-white",
                          )}
                        >
                          {type.entries.length}
                        </Badge>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </CardContent>
          </Card>

          {selectedType ? (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">{selectedType.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {searchQuery
                      ? `Menampilkan hasil pencarian untuk "${searchQuery}".`
                      : "Siswa yang saat ini sedang menjalani izin ini."}
                  </p>
                </div>
                <Badge variant="outline">
                  {visibleEntries.length} dari {selectedType.entries.length} siswa
                </Badge>
              </div>

              {visibleEntries.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center">
                    <p className="text-sm font-medium">Siswa tidak ditemukan</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Coba kata kunci lain, atau reset pencarian.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {visibleEntries.map((entry) => (
                    <DispensationCard key={entry.key} entry={entry} now={now} />
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </>
      )}

      {selectedType ? (
        <Card className="border-blue-200/60 bg-blue-50/40 dark:border-blue-400/15 dark:bg-blue-500/5">
          <CardHeader className="grid-cols-[auto_1fr] items-center gap-3 py-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/15 dark:text-blue-300">
              <UsersRound className="size-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <CardTitle className="text-sm">{selectedType.entries.length} siswa dipantau</CardTitle>
              <CardDescription className="text-xs">
                Daftar dibatasi ke jenis izin yang dipilih dan hanya siswa yang dispensasinya sedang berlangsung. Seluruh guru dan pegawai dapat memantau semua siswa yang dispen.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      ) : null}
    </div>
  );
}
