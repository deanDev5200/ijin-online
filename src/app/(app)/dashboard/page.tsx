import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  Clock,
  ContactRound,
  FileClock,
  FileText,
  ScrollText,
  Settings2,
  ShieldCheck,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { DashboardPermissionTypes } from "@/components/dashboard-permission-types";
import { LiveClock } from "@/components/live-clock";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAppUser } from "@/lib/auth/guards";
import { ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
import type { SessionUser } from "@/lib/auth/user-types";
import { prisma } from "@/lib/db";
import { syncExpiredPermissionRequests } from "@/lib/permissions/expiry";
import { getActivePermissionTypes } from "@/lib/permissions/settings";
import { PENDING_STATUSES, actionableRequestScopes } from "@/lib/permissions/status";
import { getCurrentTime } from "@/lib/permissions/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

type Stat = {
  label: string;
  value: number;
  hint: string;
  href: string;
  icon: LucideIcon;
  iconSrc?: string;
  iconWrapperClassName: string;
};

type QuickAction = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon | null;
  iconSrc?: string;
  iconWrapperClassName?: string;
};

const quickActionIconClasses = [
  "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  "bg-violet-100 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25",
  "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
  "bg-rose-100 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
  "bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25",
  "bg-orange-100 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/25",
];

function getGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 11) {
    return "Selamat pagi";
  }

  if (hour < 15) {
    return "Selamat siang";
  }

  if (hour < 18) {
    return "Selamat sore";
  }

  return "Selamat malam";
}

async function getStats(user: SessionUser): Promise<Stat[]> {
  if (user.role === "SISWA") {
    const studentScope = {
      students: { some: { studentId: user.id } },
    };

    const [total, waiting, approved] = await Promise.all([
      prisma.permissionRequest.count({ where: studentScope }),
      prisma.permissionRequest.count({
        where: {
          ...studentScope,
          status: { in: [...PENDING_STATUSES] },
        },
      }),
      prisma.permissionRequest.count({
        where: {
          ...studentScope,
          status: "APPROVED",
        },
      }),
    ]);

    return [
      {
        label: "Total Pengajuan",
        value: total,
        hint: "Izin yang melibatkan Anda",
        href: "/riwayat-request?status=ALL",
        icon: FileText,
        iconSrc: "/brand/request-document.webp",
        iconWrapperClassName:
          "bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25",
      },
      {
        label: "Menunggu",
        value: waiting,
        hint: "Sedang dalam proses persetujuan",
        href: "/riwayat-request?status=PENDING",
        icon: Clock,
        iconSrc: "/brand/history-approved.webp",
        iconWrapperClassName:
          "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
      },
      {
        label: "Disetujui",
        value: approved,
        hint: "Izin yang telah disetujui",
        href: "/riwayat-request?status=APPROVED",
        icon: CheckCircle2,
        iconSrc: "/brand/approved-document.webp",
        iconWrapperClassName:
          "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
      },
    ];
  }

  if (user.role === "ADMIN") {
    const [total, waiting, approved] = await Promise.all([
      prisma.permissionRequest.count(),
      prisma.permissionRequest.count({
        where: { status: { in: [...PENDING_STATUSES] } },
      }),
      prisma.permissionRequest.count({ where: { status: "APPROVED" } }),
    ]);

    return [
      {
        label: "Total Izin",
        value: total,
        hint: "Seluruh pengajuan di sistem",
        href: "/admin/indeks-izin?status=ALL",
        icon: ClipboardList,
        iconSrc: "/brand/request-clipboard.webp",
        iconWrapperClassName:
          "bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25",
      },
      {
        label: "Menunggu",
        value: waiting,
        hint: "Belum selesai diproses",
        href: "/admin/indeks-izin?status=PENDING",
        icon: Clock,
        iconSrc: "/brand/request-document.webp",
        iconWrapperClassName:
          "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
      },
      {
        label: "Disetujui",
        value: approved,
        hint: "Izin yang telah disetujui",
        href: "/admin/indeks-izin?status=APPROVED",
        icon: CheckCircle2,
        iconSrc: "/brand/approved-document.webp",
        iconWrapperClassName:
          "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
      },
    ];
  }

  const pendingScope = {
    OR: actionableRequestScopes(user),
  };

  const [total, waiting, approved] = await Promise.all([
    prisma.approval.count({ where: { approverId: user.id } }),
    prisma.permissionRequest.count({
      where: pendingScope,
    }),
    prisma.approval.count({
      where: { approverId: user.id, status: "APPROVED" },
    }),
  ]);

  return [
    {
      label: "Total Pengajuan",
      value: total,
      hint: "Pengajuan yang pernah Anda tinjau",
      href: "/riwayat-approval?status=ALL",
      icon: FileClock,
      iconSrc: "/brand/request-document.webp",
      iconWrapperClassName:
        "bg-sky-100 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25",
    },
    {
      label: "Menunggu",
      value: waiting,
      hint: "Perlu ditinjau dan diputuskan",
      href: "/permintaan-izin",
      icon: Clock,
      iconSrc: "/brand/approval-history.webp",
      iconWrapperClassName:
        "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
    },
    {
      label: "Disetujui",
      value: approved,
      hint: "Keputusan yang Anda berikan",
      href: "/riwayat-approval?status=APPROVED",
      icon: CheckCircle2,
      iconSrc: "/brand/approved-document.webp",
      iconWrapperClassName:
        "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
    },
  ];
}

function getQuickActions(role: AppRole): QuickAction[] {
  if (role === "SISWA") {
    return [
      {
        href: "/request-izin",
        label: "Ajukan Izin",
        description: "Buat dispensasi kegiatan asrama",
        icon: ClipboardPlus,
        iconSrc: "/brand/request-clipboard.webp",
        iconWrapperClassName:
          "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
      },
      {
        href: "/riwayat-request",
        label: "Riwayat Izin",
        description: "Lihat pengajuan dan statusnya",
        icon: ScrollText,
        iconSrc: "/brand/history-approved.webp",
        iconWrapperClassName:
          "bg-violet-100 text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25",
      },
      {
        href: "/notifikasi",
        label: "Notifikasi",
        description: "Pemberitahuan terbaru",
        icon: null,
        iconSrc: "/brand/notification-bell.webp",
        iconWrapperClassName:
          "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
      },
      {
        href: "/profil",
        label: "Profil",
        description: "Informasi akun Anda",
        icon: ContactRound,
        iconSrc: "/brand/profile-card.webp",
        iconWrapperClassName:
          "bg-rose-100 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
      },
    ];
  }

  if (role === "ADMIN") {
    return [
      {
        href: "/admin/indeks-izin",
        label: "Indeks Izin",
        description: "Rekap seluruh izin siswa",
        icon: ClipboardList,
        iconSrc: "/brand/approved-document.webp",
      },
      {
        href: "/admin/kelola-akun",
        label: "Kelola Akun",
        description: "Buat dan kelola akun pengguna",
        icon: UsersRound,
        iconSrc: "/brand/profile-card.webp",
      },
      {
        href: "/admin/pengaturan-perizinan",
        label: "Pengaturan",
        description: "Atur jenis izin dan penyetujunya",
        icon: Settings2,
      },
      {
        href: "/notifikasi",
        label: "Notifikasi",
        description: "Pemberitahuan terbaru",
        icon: null,
        iconSrc: "/brand/notification-bell.webp",
      },
    ];
  }

  return [
    {
      href: "/request-izin",
      label: "Ajukan Izin",
      description: "Ajukan dispensasi untuk diri Anda",
      icon: ClipboardPlus,
      iconSrc: "/brand/request-clipboard.webp",
    },
    {
      href: "/riwayat-request",
      label: "Riwayat Izin",
      description: "Lihat pengajuan dan statusnya",
      icon: ScrollText,
      iconSrc: "/brand/history-approved.webp",
    },
    {
      href: "/permintaan-izin",
      label: "Permintaan Izin",
      description: "Tinjau pengajuan yang menunggu",
      icon: ClipboardCheck,
    },
    {
      href: "/riwayat-approval",
      label: "Riwayat Approval",
      description: "Lihat keputusan yang pernah Anda berikan",
      icon: FileClock,
      iconSrc: "/brand/approval-history.webp",
    },
    {
      href: "/notifikasi",
      label: "Notifikasi",
      description: "Pemberitahuan terbaru",
      icon: null,
      iconSrc: "/brand/notification-bell.webp",
    },
    {
      href: "/profil",
      label: "Profil",
      description: "Informasi akun Anda",
      icon: UserRound,
      iconSrc: "/brand/profile-card.webp",
    },
  ];
}

function AccountField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-medium">{value || "â€”"}</dd>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string }>;
}) {
  const user = await requireAppUser();
  const params = await searchParams;
  await syncExpiredPermissionRequests();
  const now = getCurrentTime();
  const [stats, permissionTypes] = await Promise.all([
    getStats(user),
    getActivePermissionTypes(),
  ]);
  const quickActions = getQuickActions(user.role);
  const firstName = user.fullName.split(" ")[0] || user.fullName;
  const isStudent = user.role === "SISWA";

  const subtitle = isStudent
    ? "gunakanlah dispensasi sebaik mungkin, dan semoga mendapatkan hasil yang maksimal"
    : user.role === "ADMIN"
      ? "Kelola akun dan pantau seluruh perizinan asrama."
      : "Ajukan dispensasi untuk diri Anda atau tinjau permintaan izin yang menunggu keputusan Anda.";

  return (
    <div className="space-y-6">
      <div className="dashboard-hero relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-blue-300/30 px-4 py-4 sm:px-6 sm:py-6 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="pointer-events-none absolute -top-20 -right-12 size-56 rounded-full bg-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 left-1/3 size-48 rounded-full bg-blue-300/10"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <p className="text-sm font-medium text-blue-100">
            {getGreeting()}, {firstName}
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-balance text-white sm:text-3xl">
            Ringkasan Perizinan Terpadu
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-blue-100">
            {subtitle}
          </p>
        </div>
        <div className="relative z-10 flex w-full flex-col gap-2 sm:items-end lg:w-auto lg:shrink-0">
          <LiveClock initialNow={now.toISOString()} />
          <Badge
            variant="outline"
            className="w-fit gap-1.5 border-white/30 bg-white/15 py-1 text-white backdrop-blur"
          >
            <ShieldCheck className="size-3.5 text-blue-100" />
            Akun aktif Â· {ROLE_LABELS[user.role]}
          </Badge>
        </div>
      </div>

      {params.passwordChanged === "1" ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p>
            Username dan password berhasil disimpan. Gunakan kredensial baru
            Anda pada login berikutnya.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="group block">
            <Card className="dashboard-stat-card h-full transition-all group-hover:-translate-y-0.5 group-hover:border-blue-400/50 group-hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-blue-900/70">{stat.label}</p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-blue-950 tabular-nums">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {stat.hint}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      Lihat surat terkait
                      <ArrowUpRight className="size-3" />
                    </span>
                  </div>
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                      stat.iconSrc
                        ? "bg-transparent"
                        : stat.iconWrapperClassName,
                    )}
                  >
                    {stat.iconSrc ? (
                      <Image
                        src={stat.iconSrc}
                        alt=""
                        width={40}
                        height={40}
                        className="size-10 object-contain"
                        unoptimized
                      />
                    ) : (
                      <stat.icon className="size-5" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Aksi cepat</CardTitle>
            <CardDescription>
              Pintasan ke halaman yang paling sering Anda gunakan.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {quickActions.map((action, index) => (
              <Link
                key={action.href}
                href={action.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border p-3 transition-all hover:border-blue-400/60 hover:bg-blue-50/80",
                  index === 0
                    ? "border-blue-300/60 bg-linear-to-br from-blue-100/70 to-white"
                    : "border-blue-200/60 bg-white",
                )}
              >
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105",
                    action.iconSrc
                      ? "bg-transparent"
                      : action.iconWrapperClassName ??
                        quickActionIconClasses[
                          index % quickActionIconClasses.length
                        ],
                  )}
                >
                  {action.iconSrc ? (
                    <Image
                      src={action.iconSrc}
                      alt=""
                      width={40}
                      height={40}
                      className="size-10 object-contain"
                      unoptimized
                    />
                  ) : action.icon ? (
                    <action.icon className="size-4" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{action.label}</p>
                    {index === 0 && isStudent ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Utama
                      </Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {action.description}
                  </p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Jenis izin & persetujuan</CardTitle>
            <CardDescription>
              Setiap jenis izin dapat memiliki beberapa penyetuju yang
              ditentukan admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <DashboardPermissionTypes types={permissionTypes} />
            {isStudent ? (
              <Link
                href="/request-izin"
                className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
              >
                Lihat isian lengkap pada formulir pengajuan
                <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data akun</CardTitle>
          <CardDescription>
            Informasi ini dikelola oleh administrator asrama.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AccountField label="Nama lengkap" value={user.fullName} />
          {isStudent ? (
            <>
              <AccountField label="NIS" value={user.nis} />
              <AccountField label="Kelas" value={user.kelas} />
              <AccountField label="Grha" value={user.grha} />
            </>
          ) : (
            <>
              <AccountField label="NIP" value={user.nip} />
              <AccountField label="Peran" value={ROLE_LABELS[user.role]} />
              <AccountField label="Username" value={user.username} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

