import type { ReactNode } from "react";
import {
  CalendarClock,
  CalendarDays,
  Clock,
  MapPin,
  UserRound,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  formatDispensationClock,
  formatDispensationDate,
  formatDuration,
  getDispensationPhase,
  getDispensationProgress,
  type DispensationEntry,
  type DispensationPhase,
} from "@/lib/permissions/dispensation";
import { cn } from "@/lib/utils";

const phaseStyles: Record<
  DispensationPhase,
  {
    label: string;
    badge: string;
    rail: string;
    card: string;
    icon: string;
    timeCard: string;
    timeLabel: string;
    countdown: string;
    progressTrack: string;
    progressBar: string;
  }
> = {
  active: {
    label: "Sedang dispen",
    badge:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    rail: "bg-linear-to-b from-emerald-400 via-emerald-500 to-teal-500",
    card: "border-emerald-200/80 bg-linear-to-br from-emerald-50/80 via-white to-white dark:from-emerald-500/10 dark:via-card dark:to-card",
    icon: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15 dark:text-emerald-300",
    timeCard:
      "border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-400/20 dark:bg-emerald-500/10",
    timeLabel: "text-emerald-700/80 dark:text-emerald-300/80",
    countdown: "text-emerald-700 dark:text-emerald-300",
    progressTrack: "bg-emerald-100 dark:bg-emerald-500/15",
    progressBar: "bg-linear-to-r from-emerald-400 to-teal-500",
  },
  upcoming: {
    label: "Akan dispen",
    badge:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    rail: "bg-linear-to-b from-sky-400 via-blue-500 to-indigo-500",
    card: "border-sky-200/80 bg-linear-to-br from-sky-50/80 via-white to-white dark:from-sky-500/10 dark:via-card dark:to-card",
    icon: "bg-sky-500/10 text-sky-600 ring-sky-500/15 dark:text-sky-300",
    timeCard:
      "border-sky-200/80 bg-sky-50/80 dark:border-sky-400/20 dark:bg-sky-500/10",
    timeLabel: "text-sky-700/80 dark:text-sky-300/80",
    countdown: "text-sky-700 dark:text-sky-300",
    progressTrack: "bg-sky-100 dark:bg-sky-500/15",
    progressBar: "bg-linear-to-r from-sky-400 to-indigo-500",
  },
  done: {
    label: "Selesai",
    badge:
      "border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-300",
    rail: "bg-linear-to-b from-slate-300 via-slate-400 to-slate-500",
    card: "border-slate-200/80 bg-slate-50/60 dark:border-slate-400/15 dark:bg-slate-500/5",
    icon: "bg-slate-500/10 text-slate-500 ring-slate-500/15 dark:text-slate-300",
    timeCard:
      "border-slate-200/80 bg-white/70 dark:border-slate-400/15 dark:bg-slate-500/10",
    timeLabel: "text-slate-500/80 dark:text-slate-300/70",
    countdown: "text-slate-500 dark:text-slate-300",
    progressTrack: "bg-slate-200 dark:bg-slate-500/15",
    progressBar: "bg-slate-400",
  },
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getCountdown(
  phase: DispensationPhase,
  entry: DispensationEntry,
  now: Date,
): string {
  if (phase === "active") {
    return `Berakhir dalam ${formatDuration(entry.end.getTime() - now.getTime())}`;
  }

  if (phase === "upcoming") {
    return `Mulai dalam ${formatDuration(entry.start.getTime() - now.getTime())}`;
  }

  return `Berakhir ${formatDuration(now.getTime() - entry.end.getTime())} lalu`;
}

function TimeBlock({
  label,
  icon: Icon,
  date,
  time,
  className,
  labelClassName,
}: {
  label: string;
  icon: typeof CalendarDays;
  date: Date;
  time: string;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <div className={cn("rounded-xl border px-3 py-2.5", className)}>
      <p
        className={cn(
          "flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase",
          labelClassName,
        )}
      >
        <Icon className="size-3" />
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold tracking-tight text-foreground">
        {formatDispensationDate(date)}
      </p>
      <p className="text-xs text-muted-foreground">
        Pukul {formatDispensationClock(time)}
      </p>
    </div>
  );
}

export function DispensationCard({
  entry,
  now,
  footerAction,
}: {
  entry: DispensationEntry;
  now: Date;
  footerAction?: ReactNode;
}) {
  const phase = getDispensationPhase(entry.start, entry.end, now);
  const style = phaseStyles[phase];
  const progress = getDispensationProgress(entry.start, entry.end, now);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-xl border p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5",
        style.card,
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 w-1",
          style.rail,
        )}
        aria-hidden="true"
      />

      <div className="flex items-start gap-3">
        <Avatar size="lg" className="ring-2 ring-white/80 dark:ring-card">
          {entry.avatarUrl ? (
            <AvatarImage
              src={entry.avatarUrl}
              alt={`Foto ${entry.studentName}`}
            />
          ) : null}
          <AvatarFallback className="bg-linear-to-br from-blue-100 to-indigo-100 text-xs font-semibold text-blue-700 dark:from-blue-500/20 dark:to-indigo-500/20 dark:text-blue-200">
            {getInitials(entry.studentName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold tracking-tight">
              {entry.studentName}
            </p>
            <Badge variant="outline" className={cn("gap-1.5", style.badge)}>
              <span
                className="size-1.5 rounded-full bg-current"
                aria-hidden="true"
              />
              {style.label}
            </Badge>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span>NIS {entry.nis ?? "â€”"}</span>
            <span aria-hidden="true">Â·</span>
            <span>Kelas {entry.kelas ?? "â€”"}</span>
            <span aria-hidden="true">Â·</span>
            <span>{entry.grha ?? "â€”"}</span>
          </p>
          <p
            className={cn(
              "mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold",
              style.countdown,
            )}
          >
            <Clock className="size-3.5" />
            {getCountdown(phase, entry, now)}
          </p>
        </div>

        <span
          className={cn(
            "hidden size-9 shrink-0 items-center justify-center rounded-xl ring-1 sm:flex",
            style.icon,
          )}
          aria-hidden="true"
        >
          <CalendarClock className="size-4" />
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <TimeBlock
          label="Mulai dispen"
          icon={CalendarDays}
          date={entry.startDate}
          time={entry.startTime}
          className={style.timeCard}
          labelClassName={style.timeLabel}
        />
        <TimeBlock
          label="Dispen berakhir"
          icon={CalendarClock}
          date={entry.endDate}
          time={entry.endTime}
          className={style.timeCard}
          labelClassName={style.timeLabel}
        />
      </div>

      {phase === "active" ? (
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Progres masa dispen</span>
            <span className={style.countdown}>{progress}%</span>
          </div>
          <div
            className={cn(
              "h-1.5 overflow-hidden rounded-full",
              style.progressTrack,
            )}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label={`Progres dispen ${entry.studentName}`}
          >
            <div
              className={cn("h-full rounded-full", style.progressBar)}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-dashed border-border/70 pt-2.5 text-[11px] text-muted-foreground">
        <Badge variant="secondary" className="text-[10px]">
          {entry.typeName}
        </Badge>
        <span className="min-w-0 truncate font-medium text-foreground/80">
          {entry.purpose}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3 shrink-0" />
          {entry.place}
        </span>
        {!entry.isRequester ? (
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3 shrink-0" />
            Pengaju: {entry.requesterName}
          </span>
        ) : null}
      </div>

      {footerAction ? (
        <div className="mt-3 flex justify-end">{footerAction}</div>
      ) : null}
    </article>
  );
}

