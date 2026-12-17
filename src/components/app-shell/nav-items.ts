import {
  Bell,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileClock,
  FilePlus2,
  History,
  LayoutDashboard,
  MonitorActivity,
  Settings2,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { AppRole } from "@/lib/auth/roles";
import { canAccessDispensationMonitoring } from "@/lib/permissions/monitoring-access";
import type { StaffPosition } from "@/lib/permissions/positions";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

const dashboardItem: NavItem = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
};

const notificationsItem: NavItem = {
  href: "/notifikasi",
  label: "Notifikasi",
  icon: Bell,
};

const profileItem: NavItem = {
  href: "/profil",
  label: "Profil",
  icon: UserRound,
};

const accountSection: NavSection = {
  title: "Akun",
  items: [notificationsItem, profileItem],
};

const approvalItems: NavItem[] = [
  {
    href: "/permintaan-izin",
    label: "Permintaan Izin",
    icon: ClipboardCheck,
  },
  {
    href: "/riwayat-approval",
    label: "Riwayat Approval",
    icon: FileClock,
  },
];

const monitoringItem: NavItem = {
  href: "/monitoring-dispen",
  label: "Monitoring Dispen",
  icon: MonitorActivity,
};

const requestItems: NavItem[] = [
  {
    href: "/request-izin",
    label: "Ajukan Izin",
    icon: FilePlus2,
  },
  {
    href: "/riwayat-request",
    label: "Riwayat Izin",
    icon: History,
  },
];

const todayDispensationItem: NavItem = {
  href: "/dispen-hari-ini",
  label: "Dispen Hari Ini",
  icon: CalendarCheck2,
};

const recapItem: NavItem = {
  href: "/rekap-dispen",
  label: "Rekap Dispen",
  icon: CalendarDays,
};

const staffSections: NavSection[] = [
  { title: "Ringkasan", items: [dashboardItem] },
  { title: "Pengajuan", items: requestItems },
  { title: "Persetujuan", items: approvalItems },
  { title: "Pemantauan", items: [monitoringItem] },
  accountSection,
];

const wakasekSections: NavSection[] = [
  { title: "Ringkasan", items: [dashboardItem] },
  { title: "Pengajuan", items: requestItems },
  { title: "Pemantauan", items: [monitoringItem] },
  { title: "Persetujuan", items: approvalItems },
  accountSection,
];

const navigationByRole: Record<AppRole, NavSection[]> = {
  SISWA: [
    { title: "Ringkasan", items: [dashboardItem] },
    { title: "Pengajuan", items: requestItems },
    accountSection,
  ],
  GURU: staffSections,
  PEGAWAI: staffSections,
  ADMIN: [
    { title: "Ringkasan", items: [dashboardItem] },
    {
      title: "Manajemen",
      items: [
        {
          href: "/admin/kelola-akun",
          label: "Kelola Akun",
          icon: UsersRound,
        },
        {
          href: "/admin/pengaturan-perizinan",
          label: "Pengaturan Perizinan",
          icon: Settings2,
        },
      ],
    },
    {
      title: "Laporan",
      items: [
        {
          href: "/admin/indeks-izin",
          label: "Indeks Izin",
          icon: ClipboardList,
        },
        { href: "/monitoring-dispen", label: "Monitoring Dispen", icon: MonitorActivity },
      ],
    },
    accountSection,
  ],
};

export function getNavigation(
  role: AppRole,
  positions: readonly StaffPosition[] = [],
): NavSection[] {
  const sections = navigationByRole[role];

  if (role !== "GURU" && role !== "PEGAWAI") {
    return sections;
  }

  const monitoringItems: NavItem[] = [
    ...(positions.includes("WALI_KELAS") ? [todayDispensationItem] : []),
    ...(canAccessDispensationMonitoring({ role, positions })
      ? [monitoringItem]
      : []),
    ...(positions.includes("WALI_KELAS") ||
    positions.includes("WAKASEK_AKADEMIK")
      ? [recapItem]
      : []),
  ];

  const sectionsWithReports = sections.map((section) =>
    section.title === "Pemantauan"
      ? { ...section, items: monitoringItems }
      : section,
  );

  return sectionsWithReports.filter((section) => section.items.length > 0);
}

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getPageTitle(
  role: AppRole,
  pathname: string,
  positions: readonly StaffPosition[] = [],
): string {
  const items = getNavigation(role, positions).flatMap(
    (section) => section.items,
  );

  const matches = items
    .filter((item) => isNavItemActive(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length);

  return matches[0]?.label ?? "Dashboard";
}
