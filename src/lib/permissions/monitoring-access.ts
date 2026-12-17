import type { AppRole } from "@/lib/auth/roles";
import type { StaffPosition } from "./positions";

const BOARDING_MONITOR_POSITIONS: readonly StaffPosition[] = [
  "STAF_ASRAMA",
  "KEPALA_ASRAMA",
] as const;

type MonitoringUser = {
  role: AppRole;
  positions: readonly StaffPosition[];
};

export function canMonitorSchoolActivity(user: MonitoringUser): boolean {
  return (
    user.role === "ADMIN" ||
    user.role === "GURU" ||
    user.positions.includes("WAKASEK_AKADEMIK") ||
    user.positions.includes("WAKASEK_KESISWAAN")
  );
}

export function canMonitorOtherPermissionTypes(
  user: MonitoringUser,
): boolean {
  return (
    user.role === "ADMIN" ||
    user.positions.includes("WAKASEK_KESISWAAN") ||
    user.positions.some((position) =>
      BOARDING_MONITOR_POSITIONS.includes(position),
    )
  );
}

export function canMonitorAllPermissionTypes(user: MonitoringUser): boolean {
  return (
    canMonitorSchoolActivity(user) && canMonitorOtherPermissionTypes(user)
  );
}

export function canAccessDispensationMonitoring(
  user: MonitoringUser,
): boolean {
  return (
    canMonitorSchoolActivity(user) ||
    canMonitorOtherPermissionTypes(user)
  );
}
