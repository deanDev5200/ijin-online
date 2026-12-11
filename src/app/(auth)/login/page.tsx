import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import {
  CalendarCheck2,
  History,
  Route,
  ShieldCheck,
} from "lucide-react";

import { EdispenLogo } from "@/components/edispen-logo";
import { requireGuest } from "@/lib/auth/guards";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk",
};

const loginFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

const schoolName = process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "Sekolah Asrama";
const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "E-Dispen";

const features = [
  {
    icon: CalendarCheck2,
    title: "Ajukan izin dengan mudah",
    description:
      "Buat dispensasi kegiatan sekolah maupun asrama untuk satu atau beberapa siswa sekaligus.",
  },
  {
    icon: Route,
    title: "Alur persetujuan yang jelas",
    description:
      "Pantau keputusan Pembina/Matta Pitta hingga Wakasek secara berurutan pada setiap jenis izin.",
  },
  {
    icon: History,
    title: "Riwayat tersimpan rapi",
    description:
      "Semua pengajuan dan keputusan tersimpan untuk kebutuhan administrasi.",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  await requireGuest();

  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const showDemo =
    process.env.SEED_DEMO === "true" && process.env.NODE_ENV !== "production";

  return (
    <div
      className={`${loginFont.className} grid min-h-dvh bg-background antialiased lg:h-dvh lg:grid-cols-2 lg:overflow-hidden lg:overscroll-none`}
    >
      <aside className="login-hero relative hidden gap-[clamp(0.5rem,2vh,1.25rem)] overflow-hidden px-7 py-[clamp(1rem,3vh,2rem)] text-blue-50 lg:flex lg:flex-col lg:justify-between xl:px-12">
        <div className="pointer-events-none absolute -top-32 -left-24 size-[28rem] rounded-full bg-sky-300/30 blur-[100px]" />
        <div className="pointer-events-none absolute -right-32 -bottom-32 size-[30rem] rounded-full bg-indigo-300/25 blur-[110px]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,255,255,0.16),transparent_45%)]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.7)_1px,transparent_1px)] [background-size:56px_56px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-16 -right-24 size-[26rem] rotate-12 rounded-[3rem] border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-16 bottom-24 size-64 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-28 bottom-36 size-40 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div className="relative flex flex-col items-start gap-2">
          <EdispenLogo
            variant="full"
            priority
            className="h-[clamp(3.5rem,11vh,8rem)] w-auto drop-shadow-[0_16px_32px_rgba(8,24,40,0.55)]"
          />
          <p className="text-xs font-semibold tracking-[0.2em] text-blue-50/85 uppercase">
            {schoolName}
          </p>
        </div>

        <div className="relative max-w-xl space-y-4 [@media(max-height:820px)]:space-y-3 [@media(max-height:640px)]:space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3.5 py-1.5 text-[13px] font-semibold text-blue-100 shadow-lg shadow-blue-950/10 backdrop-blur-xl [@media(max-height:640px)]:gap-1.5 [@media(max-height:640px)]:px-3 [@media(max-height:640px)]:py-1 [@media(max-height:640px)]:text-[11px]">
            <ShieldCheck className="size-3.5" />
            Sistem Perizinan &amp; Dispensasi Digital
          </div>

          <div className="space-y-2.5 [@media(max-height:640px)]:space-y-1.5">
            <h1 className="text-[clamp(1.65rem,2.8vh_+_0.95rem,2.5rem)] leading-[1.15] font-bold tracking-tight text-balance text-white">
              Proses dispensasi lebih cepat, transparan, dan rapi.
            </h1>
            <p className="max-w-lg text-[15px] leading-relaxed text-blue-100/90 [@media(max-height:680px)]:text-[13px]">
              Ajukan dispensasi kegiatan, pantau persetujuan, dan simpan riwayat
              izin dalam satu tempat.
            </p>
          </div>

          <ul className="space-y-3 [@media(max-height:820px)]:space-y-2 [@media(max-height:640px)]:space-y-1.5">
            {features.map((feature) => (
              <li
                key={feature.title}
                className="flex gap-3 rounded-xl border border-white/15 bg-white/10 p-3 shadow-lg shadow-blue-950/10 backdrop-blur-xl transition-colors duration-200 hover:bg-white/15 [@media(max-height:820px)]:p-2.5 [@media(max-height:640px)]:gap-2.5 [@media(max-height:640px)]:p-2"
              >
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20 [@media(max-height:820px)]:size-8 [@media(max-height:640px)]:size-7">
                  <feature.icon className="size-[18px] text-blue-50 [@media(max-height:820px)]:size-4 [@media(max-height:640px)]:size-3.5" />
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-white [@media(max-height:820px)]:text-sm [@media(max-height:640px)]:text-[13px] [@media(max-height:640px)]:leading-snug">
                    {feature.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-blue-100/75 [@media(max-height:820px)]:text-xs [@media(max-height:640px)]:text-[11px] [@media(max-height:640px)]:mt-0.5">
                    {feature.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[13px] text-blue-200/70">
          © {new Date().getFullYear()} {appName} · Dikembangkan oleh Dhika Sumarta
        </p>
      </aside>

      <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden bg-linear-to-br from-blue-600 via-blue-500 to-sky-400 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:min-h-0 lg:items-center lg:justify-center lg:overflow-y-hidden lg:overscroll-none lg:bg-white lg:bg-none lg:px-8 lg:py-4">
        <div
          className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-sky-300/30 blur-3xl lg:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-1/3 -right-24 size-80 rounded-full bg-indigo-400/25 blur-3xl lg:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/2 size-96 -translate-x-1/2 rounded-full bg-white/15 blur-3xl lg:hidden"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-blue-600/30 via-blue-500/10 to-transparent lg:hidden"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0 hidden opacity-80 [background-image:radial-gradient(rgba(59,130,246,0.18)_1px,transparent_1px)] [background-size:22px_22px] lg:block" />
        <div className="pointer-events-none absolute -top-28 -right-24 hidden size-96 rounded-full bg-blue-300/25 blur-3xl lg:block" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 hidden size-96 rounded-full bg-indigo-300/20 blur-3xl lg:block" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-48 bg-linear-to-t from-white/45 via-white/10 to-transparent lg:block" />

        <div className="login-content relative mx-auto flex w-full max-w-md flex-1 flex-col justify-start py-6 lg:flex-none lg:justify-center lg:py-0">
          <div className="mb-7 flex flex-col items-start gap-1.5 lg:hidden">
            <EdispenLogo
              variant="full"
              priority
              className="h-24 w-auto drop-shadow-[0_10px_24px_rgba(8,24,40,0.45)]"
            />
            <p className="text-[11px] font-semibold tracking-[0.18em] text-blue-50/85 uppercase">
              {schoolName}
            </p>
          </div>

          <div className="mb-5 space-y-2">
            <p className="inline-flex w-fit rounded-full border border-white/30 bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md lg:border-blue-200 lg:bg-blue-50 lg:text-primary lg:backdrop-blur-none">
              PORTAL AKSES
            </p>
            <h2 className="text-2xl leading-tight font-bold tracking-tight text-white drop-shadow-sm lg:text-slate-900 lg:drop-shadow-none">
              Selamat datang kembali
            </h2>
            <p className="text-sm leading-relaxed text-blue-50/90 lg:text-slate-600">
              Masuk menggunakan akun pribadi Anda untuk mengajukan dispensasi
              dan memantau status perizinan.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_20px_50px_rgba(30,58,138,0.22)] backdrop-blur-xl">
            <LoginForm next={next} showDemo={showDemo} />
          </div>

          <p className="mt-5 text-center text-xs leading-relaxed text-white/90 lg:text-muted-foreground">
            Belum punya akun? Hubungi administrator sekolah atau asrama.
          </p>
        </div>

        <p className="relative mt-6 text-center text-[11px] leading-relaxed text-white/75 lg:hidden">
          © {new Date().getFullYear()} {appName} · Dikembangkan oleh Dhika Sumarta
        </p>

        <p className="absolute inset-x-0 bottom-12 hidden text-center text-[11px] text-slate-500/80 lg:block">
          © {new Date().getFullYear()} {appName} · Dikembangkan oleh Dhika Sumarta
        </p>
      </main>
    </div>
  );
}
