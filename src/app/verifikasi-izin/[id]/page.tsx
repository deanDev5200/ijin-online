import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { RequestDetail } from "@/components/permission/request-detail";
import { findPermissionRequestDetail } from "@/lib/permissions/queries";
import { isValidPermissionVerificationToken } from "@/lib/permissions/verification-token";

export const metadata: Metadata = {
  title: "Detail Izin",
  robots: { index: false, follow: false },
};

export default async function PermissionVerificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);
  if (!token || !isValidPermissionVerificationToken(id, token)) {
    notFound();
  }

  const request = await findPermissionRequestDetail(id);
  if (!request) notFound();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <p className="flex items-center justify-center gap-2 text-center text-xs text-slate-600">
          <ShieldCheck className="size-4 text-emerald-700" />
          Detail izin dibuka melalui QR verifikasi E-Dispen.
        </p>
        <RequestDetail request={request} />
        <p className="text-center text-xs text-slate-500">
          Untuk mengelola pengajuan,{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            masuk ke aplikasi E-Dispen
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
