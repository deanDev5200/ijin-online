import { readFile } from "node:fs/promises";
import path from "node:path";

import QRCode from "qrcode";
import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";

import { approvalLabelForRole } from "@/lib/permissions/config";
import { parseDepositItems } from "@/lib/permissions/deposit-items";
import type { PermissionRequestDetail } from "@/lib/permissions/queries";

const TEMPLATE_PATH = path.join(
  process.cwd(),
  "public",
  "forms",
  "formulir-izin-asrama-template.pdf",
);
const WHITE = rgb(1, 1, 1);
const BLACK = rgb(0, 0, 0);
const REQUEST_HISTORY_URL = "http://202.162.215.133:3005/riwayat-request";

type FormKind =
  | "curfew"
  | "deposit"
  | "activity"
  | "visit"
  | "exit"
  | "phone"
  | "home"
  | "schoolActivity";

type StudentEntry = PermissionRequestDetail["students"][number];
type ApprovalEntry = PermissionRequestDetail["approvals"][number];

function getFormKind(typeName: string): FormKind {
  const name = typeName.trim().toLocaleLowerCase("id");
  if (name.includes("kegiatan") && name.includes("sekolah")) {
    return "schoolActivity";
  }
  if (name.includes("titipan")) return "deposit";
  if (name.includes("kunjungan")) return "visit";
  if (name.includes("penggunaan hp") || name.includes("izin hp")) {
    return "phone";
  }
  if (name.includes("pulang")) return "home";
  if (name.includes("keluar")) return "exit";
  if (name.includes("jam malam")) return "curfew";
  return "activity";
}

function getTemplatePage(kind: FormKind): number {
  switch (kind) {
    case "curfew": return 0;
    case "deposit": return 1;
    case "activity": return 2;
    case "schoolActivity": return 2;
    case "visit": return 3;
    case "exit": return 4;
    case "phone": return 5;
    case "home": return 6;
  }
}

function sortedStudents(request: PermissionRequestDetail): StudentEntry[] {
  return [...request.students].sort((a, b) => {
    if (a.isRequester !== b.isRequester) return a.isRequester ? -1 : 1;
    return a.student.fullName.localeCompare(b.student.fullName, "id");
  });
}

function listStudents(
  request: PermissionRequestDetail,
  kind: FormKind,
): StudentEntry[] {
  const students = sortedStudents(request);
  return kind === "visit" || kind === "home" || kind === "deposit"
    ? students.slice(0, 1)
    : students;
}

function dateParts(date: Date) {
  return {
    weekday: new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      timeZone: "UTC",
    }).format(date),
    day: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      timeZone: "UTC",
    }).format(date),
    month: new Intl.DateTimeFormat("id-ID", {
      month: "long",
      timeZone: "UTC",
    }).format(date),
    year: new Intl.DateTimeFormat("id-ID", {
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
    full: new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
  };
}

function drawText(
  page: PDFPage,
  value: string | null | undefined,
  x: number,
  y: number,
  font: PDFFont,
  fontSize = 12,
  maxWidth = 0,
): void {
  if (!value?.trim()) return;
  let text = value.replace(/[â€“â€”]/g, "-").replace(/[\u00a0]/g, " ");
  let size = fontSize;

  if (maxWidth > 0) {
    while (size > 7 && font.widthOfTextAtSize(text, size) > maxWidth) {
      size -= 0.5;
    }
    if (font.widthOfTextAtSize(text, size) > maxWidth) {
      while (text.length > 0 && font.widthOfTextAtSize(`${text}â€¦`, size) > maxWidth) {
        text = text.slice(0, -1);
      }
      text = `${text.trimEnd()}â€¦`;
    }
  }

  page.drawText(text, { x, y, font, size, color: BLACK });
}

function coverField(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height = 14,
): void {
  page.drawRectangle({
    x,
    y: y - 3,
    width,
    height,
    color: WHITE,
    borderColor: WHITE,
  });
}

function drawField(
  page: PDFPage,
  value: string | null | undefined,
  x: number,
  y: number,
  width: number,
  font: PDFFont,
  fontSize = 12,
): void {
  coverField(page, x - 2, y, width, fontSize + 6);
  drawText(page, value, x, y, font, fontSize, width);
}

function drawMultilineField(
  page: PDFPage,
  value: string | null | undefined,
  x: number,
  baselines: number[],
  width: number,
  font: PDFFont,
  fontSize = 12,
): void {
  if (!value?.trim()) return;
  const words = value.trim().split(/\s+/u);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (
      line &&
      font.widthOfTextAtSize(candidate, fontSize) > width
    ) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);

  if (lines.length > baselines.length) {
    const lastVisibleLine = baselines.length - 1;
    lines.splice(
      lastVisibleLine,
      lines.length - lastVisibleLine,
      lines.slice(lastVisibleLine).join(" "),
    );
  }

  baselines.forEach((baseline, index) => {
    coverField(page, x - 2, baseline, width, fontSize + 7);
    drawText(page, lines[index], x, baseline, font, fontSize, width);
  });
}

function drawTableStudents(
  page: PDFPage,
  students: StudentEntry[],
  font: PDFFont,
  templatePage: number,
): void {
  const rows =
    templatePage === 0
      ? { firstY: 695.6, gap: 16.37, columns: [116, 304.6, 371.2, 482.5] }
      : templatePage === 2
        ? { firstY: 681.9, gap: 14.3, columns: [132, 375.4, 447.1] }
        : { firstY: 681.9, gap: 14.3, columns: [132, 377.8, 446.1] };

  students.forEach(({ student }, index) => {
    const y = rows.firstY - index * rows.gap;
    const profile = student.studentProfile;
    const nameX = templatePage === 2 ? 116 : rows.columns[0];
    drawText(page, student.fullName, nameX, y, font, 12, 196);
    drawText(page, profile?.nis, rows.columns[1], y, font, 12, 62);
    drawText(page, profile?.kelas, rows.columns[2], y, font, 12, 68);
    if (templatePage === 0) {
      drawText(page, profile?.grha, rows.columns[3], y, font, 12, 70);
    }
  });
}

function drawDepositStudents(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  const student = listStudents(request, "deposit")[0]?.student;
  const profile = student?.studentProfile;
  drawField(page, student?.fullName ?? request.requester.fullName, 163, 729.8, 390, font);
  drawField(page, profile?.grha, 163, 709.2, 390, font);
  drawField(page, profile?.kelas, 163, 688.4, 390, font);

  const items = parseDepositItems(request.depositItems);
  items.forEach((item, index) => {
    const y = 618.4 - index * 23.4;
    drawText(page, item.name, 182.4, y, font, 12, 164);
    drawText(page, item.quantity, 359.7, y, font, 12, 44);
    drawText(page, item.unit, 410.7, y, font, 12, 48);
    drawText(page, item.note, 530.5, y, font, 8, 21);
  });
}

function drawCurfewFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  const date = dateParts(request.startDate);
  drawField(page, date.weekday, 126, 516, 88, font);
  drawField(page, date.day, 282, 516, 38, font);
  drawField(page, date.month, 376, 516, 125, font);
  drawField(page, date.year, 61, 495.3, 73, font);
  drawMultilineField(page, request.purpose, 188, [453.9, 412.5], 390, font);
  drawField(page, request.place, 188, 371.1, 390, font);
  drawField(page, request.startTime, 294, 350.5, 70, font);
  drawField(page, request.endTime, 466, 350.5, 78, font);
  drawField(page, request.mentor?.fullName, 188, 309.1, 390, font);
}

function drawActivityFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  drawMultilineField(page, request.purpose, 135, [455.5, 427.5], 420, font);
  drawField(page, dateParts(request.startDate).full, 135, 399.7, 420, font);
  drawField(page, `${request.startTime} - ${request.endTime} WITA`, 135, 373.9, 420, font);
  drawField(page, request.place, 135, 350, 420, font);
}

function drawVisitFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  const student = listStudents(request, "visit")[0]?.student;
  const profile = student?.studentProfile;
  drawField(page, student?.fullName ?? request.requester.fullName, 141.7, 687.5, 400, font);
  drawField(page, profile?.grha, 141.7, 666.7, 400, font);
  drawField(page, dateParts(request.startDate).full, 141.7, 646, 400, font);
  drawField(page, request.visitorName, 141.7, 625.3, 400, font);
  drawField(page, request.purpose, 141.7, 604.6, 400, font);
}

function drawExitFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  drawMultilineField(page, request.purpose, 135, [513.2, 485.2], 420, font);
  drawField(page, dateParts(request.startDate).full, 135, 457.4, 420, font);
  drawField(page, `${request.startTime} - ${request.endTime} WITA`, 135, 431.6, 420, font);
  drawField(page, request.place, 135, 407.7, 420, font);
}

function drawPhoneFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  drawField(page, request.phoneUse, 260.6, 513.2, 300, font);
  drawField(page, request.additionalNotes, 56.6, 485.2, 500, font);
  drawField(page, dateParts(request.startDate).full, 135, 457.4, 420, font);
  drawField(page, `${request.startTime} - ${request.endTime} WITA`, 135, 431.6, 420, font);
}

function drawHomeFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  font: PDFFont,
): void {
  const student = listStudents(request, "home")[0]?.student;
  const profile = student?.studentProfile;
  const start = dateParts(request.startDate);
  const end = dateParts(request.endDate);
  drawField(page, student?.fullName ?? request.requester.fullName, 200.7, 419.6, 690, font);
  drawField(page, profile?.kelas, 200.7, 399, 690, font);
  drawField(page, profile?.grha, 200.7, 378.2, 690, font);
  drawField(page, `${start.full}, pukul ${request.startTime}`, 202.6, 357.6, 690, font);
  drawField(page, `${end.full}, pukul ${request.endTime}`, 202.3, 336.8, 690, font);
  drawMultilineField(page, request.purpose, 200.3, [316.2, 296], 690, font);
}

type ApprovalArea = {
  x: number;
  y: number;
  width: number;
  height: number;
  columns: number;
};

function getApprovalArea(kind: FormKind, pageWidth: number): ApprovalArea {
  switch (kind) {
    case "curfew":
      return { x: 36, y: 70, width: pageWidth - 72, height: 185, columns: 2 };
    case "deposit":
      return { x: 36, y: 170, width: pageWidth - 72, height: 190, columns: 3 };
    case "activity":
    case "schoolActivity":
      return { x: 36, y: 35, width: pageWidth - 72, height: 255, columns: 3 };
    case "visit":
      return { x: 36, y: 250, width: pageWidth - 72, height: 260, columns: 2 };
    case "exit":
      return { x: 36, y: 45, width: pageWidth - 72, height: 245, columns: 2 };
    case "phone":
      return { x: 36, y: 165, width: pageWidth - 72, height: 170, columns: 2 };
    case "home":
      return { x: 36, y: 20, width: pageWidth - 72, height: 245, columns: 4 };
  }
}

function drawCenteredText(
  page: PDFPage,
  value: string | null | undefined,
  centerX: number,
  y: number,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): void {
  if (!value?.trim()) return;

  const text = value.replace(/[â€“â€”]/g, "-").replace(/[\u00a0]/g, " ");
  let size = fontSize;
  while (size > 7 && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 0.5;
  }
  const textWidth = Math.min(font.widthOfTextAtSize(text, size), maxWidth);
  drawText(page, text, centerX - textWidth / 2, y, font, size, maxWidth);
}

function getApprovalLabel(
  approval: ApprovalEntry,
  request: PermissionRequestDetail,
): string {
  if (approval.label?.trim()) return approval.label.trim();
  if (approval.role === "PEMBINA") {
    return request.type.mentorRole === "MATTA_PITTA" ? "Matta Pitta" : "Pembina";
  }
  return approvalLabelForRole(approval.role);
}

function drawSchoolActivityTitle(page: PDFPage, bold: PDFFont): void {
  page.drawRectangle({
    x: 175,
    y: 752,
    width: 262,
    height: 26,
    color: WHITE,
    borderColor: WHITE,
  });
  drawCenteredText(
    page,
    "FORM DISPENSASI KEGIATAN SEKOLAH",
    page.getWidth() / 2,
    768,
    bold,
    12,
    page.getWidth() - 100,
  );
}

function drawDynamicApprovals(
  page: PDFPage,
  request: PermissionRequestDetail,
  image: Awaited<ReturnType<PDFDocument["embedPng"]>>,
  fonts: { regular: PDFFont; bold: PDFFont },
): void {
  const { regular, bold } = fonts;
  const approvals = [...request.approvals]
    .filter((approval) => approval.status === "APPROVED")
    .sort((a, b) => a.step - b.step);
  if (approvals.length === 0) return;

  const kind = getFormKind(request.type.name);
  const area = getApprovalArea(kind, page.getWidth());
  // Hapus tanda tangan contoh pada template sebelum menggambar persetujuan yang sebenarnya.
  const clearPadding =
    kind === "activity" || kind === "schoolActivity" ? 50 : 20;
  page.drawRectangle({
    x: 0,
    y: 0,
    width: page.getWidth(),
    height: area.y + area.height + clearPadding,
    color: WHITE,
    borderColor: WHITE,
  });

  const columns = Math.min(area.columns, approvals.length);
  const rows = Math.ceil(approvals.length / columns);
  const colWidth = area.width / columns;
  const rowHeight = Math.floor(area.height / rows);
  const startY = area.y + area.height - 10;

  approvals.forEach((approval, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const itemsInRow = Math.min(columns, approvals.length - row * columns);
    const rowOffset = ((columns - itemsInRow) * colWidth) / 2;
    const centerX = area.x + rowOffset + col * colWidth + colWidth / 2;
    const topY = startY - row * rowHeight;
    const label = getApprovalLabel(approval, request);
    const qrSize = 42;

    drawCenteredText(page, label, centerX, topY, bold, 11, colWidth - 16);
    page.drawImage(image, {
      x: centerX - qrSize / 2,
      y: topY - 16 - qrSize,
      width: qrSize,
      height: qrSize,
    });
    drawCenteredText(
      page,
      approval.approver?.fullName ?? "-",
      centerX,
      topY - 72,
      regular,
      10,
      colWidth - 16,
    );
    const nip = approval.approver?.staffProfile?.nip;
    if (nip) {
      drawCenteredText(page, `NIP. ${nip}`, centerX, topY - 86, regular, 9, colWidth - 16);
    }
  });
}

function drawStudentTableHeader(
  page: PDFPage,
  templatePage: number,
  bold: PDFFont,
): void {
  if (templatePage !== 2) return;

  page.drawRectangle({
    x: 354,
    y: 692,
    width: 68,
    height: 12,
    color: WHITE,
    borderColor: WHITE,
  });
  drawCenteredText(page, "NIS", 388, 696, bold, 10, 36);
}

function drawFormFields(
  page: PDFPage,
  request: PermissionRequestDetail,
  kind: FormKind,
  templatePage: number,
  offset: number,
  fonts: { regular: PDFFont; bold: PDFFont },
): void {
  if (kind === "deposit") {
    drawDepositStudents(page, request, fonts.regular);
    return;
  }

  if (kind === "visit") {
    drawVisitFields(page, request, fonts.regular);
    return;
  }

  if (kind === "home") {
    drawHomeFields(page, request, fonts.regular);
    return;
  }

  const students = listStudents(request, kind).slice(
    offset,
    offset + (templatePage === 2 ? 15 : 10),
  );
  drawTableStudents(page, students, fonts.regular, templatePage);
  drawStudentTableHeader(page, templatePage, fonts.bold);

  switch (kind) {
    case "curfew":
      drawCurfewFields(page, request, fonts.regular);
      break;
    case "activity":
      drawActivityFields(page, request, fonts.regular);
      break;
    case "schoolActivity":
      drawActivityFields(page, request, fonts.regular);
      break;
    case "exit":
      drawExitFields(page, request, fonts.regular);
      break;
    case "phone":
      drawPhoneFields(page, request, fonts.regular);
      break;
  }
}

export async function createPermissionFormPdf(
  request: PermissionRequestDetail,
): Promise<Buffer> {
  const kind = getFormKind(request.type.name);
  const output = await PDFDocument.create();
  const regular = await output.embedFont(StandardFonts.TimesRoman);
  const bold = await output.embedFont(StandardFonts.TimesRomanBold);
  const qrBuffer = await QRCode.toBuffer(REQUEST_HISTORY_URL, {
    type: "png",
    width: 320,
    margin: 1,
    errorCorrectionLevel: "H",
  });
  const qrImage = await output.embedPng(qrBuffer);

  const templateBytes = await readFile(TEMPLATE_PATH);
  const template = await PDFDocument.load(templateBytes);
  const pageIndex = getTemplatePage(kind);
  const studentCount = listStudents(request, kind).length;
  const rowLimit =
    kind === "activity" || kind === "schoolActivity"
      ? 15
      : kind === "visit" || kind === "home" || kind === "deposit"
        ? 1
        : 10;
  const pageCount = Math.max(1, Math.ceil(studentCount / rowLimit));
  const copiedPages = await output.copyPages(
    template,
    Array.from({ length: pageCount }, () => pageIndex),
  );

  copiedPages.forEach((page, index) => {
    output.addPage(page);
    const offset = index * rowLimit;
    drawFormFields(page, request, kind, pageIndex, offset, { regular, bold });
    if (kind === "schoolActivity") {
      drawSchoolActivityTitle(page, bold);
    }
    // Hanya render approval yang benar-benar ada di web (data request), bukan contoh template.
    drawDynamicApprovals(page, request, qrImage, { regular, bold });
  });

  return Buffer.from(await output.save());
}

