import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-header-card relative overflow-hidden rounded-2xl border border-blue-300/30 px-4 py-4 shadow-[0_24px_46px_-30px_rgba(30,58,138,0.85)] sm:px-6 sm:py-6">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-white/80 via-blue-200/70 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-6 -right-4 size-28 rounded-full border border-white/20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-16 left-1/3 size-40 rounded-full bg-blue-300/10"
        aria-hidden="true"
      />
      <div className="page-header-content relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <span
            className="mb-3 block h-1 w-9 rounded-full bg-linear-to-r from-blue-100 to-blue-100/25"
            aria-hidden="true"
          />
          <h2 className="text-2xl font-semibold tracking-tight text-balance text-white sm:text-3xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-blue-100">
              {description}
            </p>
          ) : null}
        </div>
        {children ? (
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}
