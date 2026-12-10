import type { RequestStatus } from "@/generated/prisma/enums";

/**
 * The school runs on WITA (UTC+8). Indonesia has no daylight saving time, so a
 * fixed offset keeps the date/time strings stored on each request aligned with
 * the wall clock shown to staff (see `LiveClock`).
 */
const SCHOOL_UTC_OFFSET = "+08:00";

export const SCHOOL_TIMEZONE_LABEL = "WITA";

export type DispensationPhase = "active" | "upcoming" | "done";

export type DispensationEntry = {
  key: string;
  requestId: string;
  studentId: string;
  studentName: string;
  avatarUrl: string | null;
  nis: string | null;
  kelas: string | null;
  grha: string | null;
  typeName: string;
  purpose: string;
  place: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  /** Absolute start/end instants combining the date and time fields. */
  start: Date;
  end: Date;
  requesterName: string;
  isRequester: boolean;
  status: RequestStatus;
};

/** Combines a `@db.Date` value and a `HH:MM` string into a school-time instant. */
export function getSchoolDateTime(date: Date, time: string): Date {
  const datePart = date.toISOString().slice(0, 10);

  return new Date(`${datePart}T${time}:00${SCHOOL_UTC_OFFSET}`);
}

export function getDispensationPhase(
  start: Date,
  end: Date,
  now: Date,
): DispensationPhase {
  if (now.getTime() < start.getTime()) {
    return "upcoming";
  }

  if (now.getTime() >= end.getTime()) {
    return "done";
  }

  return "active";
}

/** Elapsed share of an active dispensation, clamped to 0–100. */
export function getDispensationProgress(
  start: Date,
  end: Date,
  now: Date,
): number {
  const total = end.getTime() - start.getTime();

  if (total <= 0) {
    return 100;
  }

  const elapsed = now.getTime() - start.getTime();

  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
}

/** Human-readable duration in Indonesian, at most two units. */
export function formatDuration(milliseconds: number): string {
  const totalMinutes = Math.max(
    0,
    Math.round(Math.abs(milliseconds) / 60_000),
  );
  const days = Math.floor(totalMinutes / 1_440);
  const hours = Math.floor((totalMinutes % 1_440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];

  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (days === 0 && minutes > 0) parts.push(`${minutes} menit`);

  return parts.join(" ") || "kurang dari 1 menit";
}

/** "Senin, 1 Januari 2026" without a timezone shift on `@db.Date` values. */
export function formatDispensationDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDispensationClock(time: string): string {
  return `${time} ${SCHOOL_TIMEZONE_LABEL}`;
}

/** Today's calendar date in the school timezone, formatted as YYYY-MM-DD. */
export function getTodayInSchool(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const getPart = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value ?? "01";

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}
