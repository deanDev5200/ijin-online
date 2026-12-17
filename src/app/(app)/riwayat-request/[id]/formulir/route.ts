import { requireAppUser } from "@/lib/auth/guards";
import { createPermissionFormPng } from "@/lib/permissions/image-form";
import {
  findPermissionRequestDetail,
} from "@/lib/permissions/queries";

export const runtime = "nodejs";

function createFileName(typeName: string): string {
  const slug = typeName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return `formulir-${slug || "izin"}.png`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAppUser();
  const { id } = await params;
  const request = await findPermissionRequestDetail(id);

  if (!request || request.requesterId !== user.id) {
    return new Response("Pengajuan tidak ditemukan.", { status: 404 });
  }

  if (
    request.status !== "APPROVED" ||
    request.approvals.some((approval) => approval.status !== "APPROVED")
  ) {
    return new Response(
      "Formulir hanya tersedia setelah semua persetujuan selesai.",
      { status: 409 },
    );
  }

  const png = await createPermissionFormPng(request);
  const filename = createFileName(request.type.name);

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
