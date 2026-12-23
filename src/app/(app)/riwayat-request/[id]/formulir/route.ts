import { requireAppUser } from "@/lib/auth/guards";
import { createPermissionFormPdf } from "@/lib/permissions/pdf-form";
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

  return `formulir-${slug || "izin"}.pdf`;
}

export async function GET(
  _httpRequest: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAppUser();
  const { id } = await params;
  const permissionRequest = await findPermissionRequestDetail(id);

  const isIncluded =
    permissionRequest?.requesterId === user.id ||
    permissionRequest?.students.some((entry) => entry.student.id === user.id);

  if (!permissionRequest || !isIncluded) {
    return new Response("Pengajuan tidak ditemukan.", { status: 404 });
  }

  if (
    permissionRequest.status !== "APPROVED" ||
    permissionRequest.approvals.length === 0 ||
    permissionRequest.approvals.some((approval) => approval.status !== "APPROVED")
  ) {
    return new Response(
      "Formulir hanya tersedia setelah semua persetujuan selesai.",
      { status: 409 },
    );
  }

  const pdf = await createPermissionFormPdf(permissionRequest);
  const filename = createFileName(permissionRequest.type.name);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
