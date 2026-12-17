import sharp from "sharp";

import {
  approvalLabelForRole,
  fieldLabel,
  getPermissionTypeConfig,
  hasField,
  parseMentorRole,
} from "@/lib/permissions/config";
import { parseDepositItems } from "@/lib/permissions/deposit-items";
import { formatDateRange } from "@/lib/permissions/dates";
import type { PermissionRequestDetail } from "@/lib/permissions/queries";

const WIDTH = 1240;
const PAPER_X = 64;
const PAPER_WIDTH = WIDTH - PAPER_X * 2;
const CONTENT_X = PAPER_X + 56;
const CONTENT_WIDTH = PAPER_WIDTH - 112;
const STUDENTS_PER_SECTION = 20;

type FormKind =
  | "curfew"
  | "deposit"
  | "activity"
  | "visit"
  | "exit"
  | "phone"
  | "home"
  | "generic";
type FormStudent = PermissionRequestDetail["students"][number];
type FormRow = { label: string; value: string | null | undefined };
type DrawnSection = { svg: string; height: number };

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function text(value: string, x: number, y: number, className = "body"): string {
  return `<text class="${className}" x="${x}" y="${y}">${escapeXml(value)}</text>`;
}

function wrapText(value: string, maxChars: number): string[] {
  const words = value.trim().split(/\s+/u);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (line) lines.push(line);
      line = "";
      for (let offset = 0; offset < word.length; offset += maxChars) {
        const part = word.slice(offset, offset + maxChars);
        if (part.length === maxChars) lines.push(part);
        else line = part;
      }
      continue;
    }

    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

function multilineText(
  lines: string[],
  x: number,
  y: number,
  className: string,
  lineHeight: number,
): string {
  return `<text class="${className}" x="${x}" y="${y}">${lines
    .map(
      (line, index) =>
        `<tspan x="${x}" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join("")}</text>`;
}

function getFormKind(typeName: string): FormKind {
  const name = typeName.toLocaleLowerCase("id");
  if (name.includes("titipan")) return "deposit";
  if (name.includes("kunjungan")) return "visit";
  if (name.includes("penggunaan hp") || name.includes("izin hp")) return "phone";
  if (name.includes("pulang")) return "home";
  if (name.includes("keluar")) return "exit";
  if (name.includes("jam malam")) return "curfew";
  if (name.includes("kegiatan")) return "activity";
  return "generic";
}

function getTitle(typeName: string, kind: FormKind): string {
  switch (kind) {
    case "curfew": return "FORM IJIN JAM MALAM ASRAMA";
    case "deposit": return "FORM TITIPAN SISWA";
    case "activity": return `FORM ${typeName.toLocaleUpperCase("id")}`;
    case "visit": return "FORM KUNJUNGAN KELUARGA";
    case "exit": return "FORM IJIN KELUAR ASRAMA";
    case "phone": return "FORM IJIN PENGGUNAAN HP";
    case "home": return "FORM IJIN PULANG";
    case "generic": return `FORM ${typeName.toLocaleUpperCase("id")}`;
  }
}

function getIntro(kind: FormKind): string {
  switch (kind) {
    case "curfew":
      return "Untuk mengembangkan kemampuan diri dalam bidang akademik dan non-akademik, nama siswa berikut menggunakan jam malam untuk kegiatan ini.";
    case "deposit":
      return "Dalam rangka memenuhi kebutuhan siswa di sekolah, barang berikut dititipkan sesuai dengan daftar.";
    case "activity":
      return "Berikut data dispensasi kegiatan sekolah yang telah memperoleh persetujuan.";
    case "visit":
      return "Untuk keperluan pribadi dan pemulihan psikologi siswa di asrama, berikut data kunjungan keluarga yang telah disetujui.";
    case "exit":
      return "Berikut data izin keluar asrama yang telah memperoleh persetujuan.";
    case "phone":
      return "Berikut data izin penggunaan HP yang telah memperoleh persetujuan.";
    case "home":
      return "Berikut data izin pulang yang telah memperoleh persetujuan.";
    case "generic":
      return "Berikut data pengajuan izin yang telah memperoleh persetujuan.";
  }
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatTime(start: string, end: string): string {
  if (start && end) return `${start} – ${end} WITA`;
  if (start || end) return `${start || end} WITA`;
  return "";
}

function sortedStudents(request: PermissionRequestDetail): FormStudent[] {
  return [...request.students].sort((a, b) => {
    if (a.isRequester !== b.isRequester) return a.isRequester ? -1 : 1;
    return a.student.fullName.localeCompare(b.student.fullName, "id");
  });
}

function formStudents(
  request: PermissionRequestDetail,
  kind: FormKind,
): FormStudent[] {
  const students = sortedStudents(request);
  return kind === "visit" || kind === "home" ? students.slice(0, 1) : students;
}

function detailRows(
  request: PermissionRequestDetail,
  kind: FormKind,
): FormRow[] {
  const config = getPermissionTypeConfig(request.type);
  const student = formStudents(request, kind)[0]?.student;
  const profile = student?.studentProfile;

  if (kind === "visit") {
    return [
      { label: "Nama siswa", value: student?.fullName ?? request.requester.fullName },
      { label: "Grha", value: profile?.grha },
      { label: "Hari / tanggal", value: formatDate(request.startDate) },
      { label: "Yang datang", value: request.visitorName },
      { label: "Keperluan", value: hasField(config, "purpose") ? request.purpose : "" },
    ];
  }

  if (kind === "home") {
    return [
      { label: "Nama", value: student?.fullName ?? request.requester.fullName },
      { label: "Kelas", value: profile?.kelas },
      { label: "Grha", value: profile?.grha },
      { label: "Hari / tanggal kepulangan", value: `${formatDate(request.startDate)} · ${request.startTime} WITA` },
      { label: "Hari / tanggal kedatangan", value: `${formatDate(request.endDate)} · ${request.endTime} WITA` },
      { label: "Alasan / keperluan", value: hasField(config, "purpose") ? request.purpose : "" },
    ];
  }

  if (kind === "deposit") {
    return [
      { label: "Nama", value: student?.fullName ?? request.requester.fullName },
      { label: "Grha", value: profile?.grha },
      { label: "Kelas", value: profile?.kelas },
    ];
  }

  const rows: FormRow[] = [];
  if (hasField(config, "purpose")) {
    rows.push({
      label: kind === "curfew" ? "Nama / jenis kegiatan" :
        kind === "activity" || kind === "exit" ? "Untuk" : fieldLabel(config, "purpose"),
      value: request.purpose,
    });
  }
  if (hasField(config, "phoneUse")) {
    rows.push({ label: fieldLabel(config, "phoneUse"), value: request.phoneUse });
  }
  if (hasField(config, "startDate")) {
    rows.push({
      label: "Hari / tanggal",
      value: request.startDate.getTime() === request.endDate.getTime()
        ? formatDate(request.startDate)
        : formatDateRange(request.startDate, request.endDate),
    });
  }
  if (hasField(config, "time")) {
    rows.push({
      label: kind === "curfew" ? "Waktu kegiatan" : "Waktu",
      value: formatTime(request.startTime, request.endTime),
    });
  }
  if (hasField(config, "place")) {
    rows.push({ label: "Tempat", value: request.place });
  }
  if (kind === "curfew" && request.mentor) {
    rows.push({ label: "Pemberi tugas", value: request.mentor.fullName });
  }
  if (request.additionalNotes) {
    rows.push({
      label: fieldLabel(config, "additionalNotes"),
      value: request.additionalNotes,
    });
  }
  return rows;
}

function makeHeader(title: string, request: PermissionRequestDetail): string {
  const date = formatDate(request.createdAt);
  return [
    `<rect x="${PAPER_X}" y="42" width="${PAPER_WIDTH}" height="174" rx="28" fill="#102c68"/>`,
    `<circle cx="${PAPER_X + 68}" cy="112" r="32" fill="#ffffff" fill-opacity=".12"/>`,
    text("E-DISPEN", PAPER_X + 36, 118, "logo"),
    text("FORMULIR E-DISPEN", PAPER_X + 122, 91, "eyebrow"),
    text("SMK NEGERI BALI MANDARA", PAPER_X + 122, 128, "school"),
    text(title, PAPER_X + 122, 170, "form-title"),
    `<rect x="${PAPER_X + PAPER_WIDTH - 224}" y="67" width="172" height="32" rx="16" fill="#dcfce7"/>`,
    `<circle cx="${PAPER_X + PAPER_WIDTH - 205}" cy="83" r="6" fill="#16a34a"/>`,
    text("DISETUJUI", PAPER_X + PAPER_WIDTH - 190, 88, "status"),
    text(`Diterbitkan ${date}`, PAPER_X + 122, 194, "header-meta"),
  ].join("");
}

function sectionHeader(title: string, y: number): string {
  return [
    `<rect x="${CONTENT_X}" y="${y}" width="5" height="22" rx="2.5" fill="#2563eb"/>`,
    text(title, CONTENT_X + 16, y + 17, "section-title"),
  ].join("");
}

function makeStudentTable(
  students: FormStudent[],
  kind: FormKind,
  y: number,
  startIndex = 0,
): string {
  const columns = kind === "curfew"
    ? [
        { label: "NO.", key: "no", width: 60 },
        { label: "NAMA SISWA", key: "name", width: 390 },
        { label: "NIS", key: "nis", width: 170 },
        { label: "KELAS", key: "kelas", width: 170 },
        { label: "GRHA", key: "grha", width: 210 },
      ]
    : [
        { label: "NO.", key: "no", width: 60 },
        { label: "NAMA SISWA", key: "name", width: 430 },
        { label: "NIS", key: "nis", width: 210 },
        { label: "KELAS", key: "kelas", width: 300 },
      ];
  const tableX = CONTENT_X;
  const tableWidth = CONTENT_WIDTH;
  const headerHeight = 42;
  const rowHeight = 38;
  let svg = `<rect x="${tableX}" y="${y}" width="${tableWidth}" height="${headerHeight}" rx="9" fill="#eff6ff"/>`;
  let x = tableX;

  for (const column of columns) {
    svg += text(column.label, x + 12, y + 26, "table-heading");
    x += column.width;
  }

  students.forEach(({ student }, rowIndex) => {
    const rowY = y + headerHeight + rowIndex * rowHeight;
    const fill = rowIndex % 2 === 0 ? "#ffffff" : "#f8fafc";
    svg += `<rect x="${tableX}" y="${rowY}" width="${tableWidth}" height="${rowHeight}" fill="${fill}"/>`;
    svg += `<line x1="${tableX}" y1="${rowY + rowHeight}" x2="${tableX + tableWidth}" y2="${rowY + rowHeight}" stroke="#e2e8f0"/>`;

    const profile = student.studentProfile;
    const values: Record<string, string> = {
      no: String(startIndex + rowIndex + 1).padStart(2, "0"),
      name: student.fullName,
      nis: profile?.nis ?? "—",
      kelas: profile?.kelas ?? "—",
      grha: profile?.grha ?? "—",
    };

    x = tableX;
    for (const column of columns) {
      const maxChars = Math.floor((column.width - 24) / 8.5);
      const value = values[column.key] ?? "";
      const safeValue = value.length > maxChars
        ? `${value.slice(0, Math.max(0, maxChars - 1))}…`
        : value;
      svg += text(safeValue, x + 12, rowY + 25, column.key === "name" ? "table-name" : "table-cell");
      x += column.width;
    }
  });

  const height = headerHeight + students.length * rowHeight;
  svg += `<rect x="${tableX}" y="${y}" width="${tableWidth}" height="${height}" rx="9" fill="none" stroke="#dbe4f0"/>`;
  return svg;
}

function makeDetailCards(rows: FormRow[], y: number): DrawnSection {
  const visibleRows = rows.filter((row) => row.value?.trim());
  if (visibleRows.length === 0) return { svg: "", height: 0 };

  const gap = 14;
  const columns = visibleRows.length === 1 ? 1 : 2;
  const cardWidth = (CONTENT_WIDTH - gap * (columns - 1)) / columns;
  const valueMaxChars = Math.floor((cardWidth - 36) / 8.5);
  const rowHeights: number[] = [];
  const wrappedRows = visibleRows.map((row) =>
    wrapText(row.value!, valueMaxChars),
  );
  for (let index = 0; index < visibleRows.length; index += columns) {
    rowHeights.push(
      Math.max(
        ...wrappedRows.slice(index, index + columns).map((lines) =>
          Math.max(78, 51 + lines.length * 20),
        ),
      ),
    );
  }

  let svg = "";

  visibleRows.forEach((row, index) => {
    const column = index % columns;
    const rowIndex = Math.floor(index / columns);
    const x = CONTENT_X + column * (cardWidth + gap);
    const top =
      y +
      rowHeights
        .slice(0, rowIndex)
        .reduce((height, current) => height + current + 12, 0);
    const cardHeight = rowHeights[rowIndex];
    const lines = wrappedRows[index];

    svg += `<rect x="${x}" y="${top}" width="${cardWidth}" height="${cardHeight}" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>`;
    svg += text(row.label.toLocaleUpperCase("id"), x + 18, top + 25, "detail-label");
    svg += multilineText(lines, x + 18, top + 53, "detail-value", 20);
  });

  return {
    svg,
    height: rowHeights.reduce((height, current) => height + current, 0) +
      (rowHeights.length - 1) * 12,
  };
}

function makeDepositTable(
  request: PermissionRequestDetail,
  y: number,
): DrawnSection {
  const items = parseDepositItems(request.depositItems);
  const rows = items.length > 0
    ? items
    : [{ name: "", quantity: "", unit: "", note: "" }];
  const columns = [
    { label: "NO.", key: "no", width: 50 },
    { label: "NAMA BARANG", key: "name", width: 250 },
    { label: "JUMLAH", key: "quantity", width: 100 },
    { label: "SATUAN", key: "unit", width: 100 },
    { label: "CEK KESESUAIAN", key: "check", width: 220 },
    { label: "KETERANGAN", key: "note", width: 280 },
  ];
  const tableX = CONTENT_X;
  const tableWidth = CONTENT_WIDTH;
  const headerHeight = 44;
  const maxCharsByKey: Record<string, number> = {
    no: 4,
    name: 27,
    quantity: 10,
    unit: 10,
    check: 10,
    note: 32,
  };
  const wrappedItems = rows.map((item, index) => ({
    no: String(index + 1).padStart(2, "0"),
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    check: "□",
    note: item.note,
  }));
  const rowHeights = wrappedItems.map((item) => {
    const lineCount = Math.max(
      ...Object.entries(item).map(([key, value]) =>
        wrapText(value, maxCharsByKey[key] ?? 12).length,
      ),
    );
    return Math.max(40, lineCount * 18 + 14);
  });
  let svg = `<rect x="${tableX}" y="${y}" width="${tableWidth}" height="${headerHeight}" rx="9" fill="#eff6ff"/>`;
  let x = tableX;
  for (const column of columns) {
    svg += text(column.label, x + 10, y + 27, "table-heading");
    x += column.width;
  }
  rows.forEach((item, index) => {
    const rowY =
      y +
      headerHeight +
      rowHeights.slice(0, index).reduce((total, height) => total + height, 0);
    const rowHeight = rowHeights[index];
    svg += `<rect x="${tableX}" y="${rowY}" width="${tableWidth}" height="${rowHeight}" fill="${index % 2 === 0 ? "#fff" : "#f8fafc"}"/>`;
    svg += `<line x1="${tableX}" y1="${rowY + rowHeight}" x2="${tableX + tableWidth}" y2="${rowY + rowHeight}" stroke="#e2e8f0"/>`;
    const values = wrappedItems[index];
    x = tableX;
    for (const column of columns) {
      const lines = wrapText(
        values[column.key as keyof typeof values] ?? "",
        maxCharsByKey[column.key] ?? 12,
      );
      svg += multilineText(lines, x + 10, rowY + 24, "table-cell", 18);
      x += column.width;
    }
  });
  const height =
    headerHeight + rowHeights.reduce((total, rowHeight) => total + rowHeight, 0);
  svg += `<rect x="${tableX}" y="${y}" width="${tableWidth}" height="${height}" rx="9" fill="none" stroke="#dbe4f0"/>`;
  return { svg, height };
}

function approverLabel(
  approval: PermissionRequestDetail["approvals"][number],
  request: PermissionRequestDetail,
): string {
  if (approval.label?.trim()) return approval.label.trim();
  if (approval.role === "PEMBINA") {
    return parseMentorRole(request.type.mentorRole) === "MATTA_PITTA"
      ? "Matta Pitta"
      : "Pembina";
  }
  return approvalLabelForRole(approval.role);
}

function makeApprovals(request: PermissionRequestDetail, y: number): string {
  const approvals = [...request.approvals].sort((a, b) => a.step - b.step);
  const gap = 14;
  const columns = approvals.length > 2 ? 3 : 2;
  const cardWidth = (CONTENT_WIDTH - gap * (columns - 1)) / columns;
  const cardHeight = 128;
  let svg = "";

  approvals.forEach((approval, index) => {
    const column = index % columns;
    const line = Math.floor(index / columns);
    const x = CONTENT_X + column * (cardWidth + gap);
    const top = y + line * (cardHeight + 12);
    const isApproved = approval.status === "APPROVED";
    const color = isApproved ? "#15803d" : "#b45309";
    const background = isApproved ? "#f0fdf4" : "#fffbeb";
    const name = approval.approver?.fullName ?? "Nama penyetuju tidak tercatat";
    const nip = approval.approver?.staffProfile?.nip;
    const maxChars = Math.floor((cardWidth - 38) / 8.5);
    const safeName = name.length > maxChars
      ? `${name.slice(0, maxChars - 1)}…`
      : name;

    svg += `<rect x="${x}" y="${top}" width="${cardWidth}" height="${cardHeight}" rx="14" fill="${background}" stroke="${isApproved ? "#bbf7d0" : "#fde68a"}"/>`;
    svg += `<circle cx="${x + 25}" cy="${top + 25}" r="11" fill="${color}"/>`;
    svg += `<path d="M${x + 20} ${top + 25} l3 3 l7 -7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += text("DISETUJUI OLEH", x + 45, top + 29, "approval-state");
    svg += text(approverLabel(approval, request), x + 16, top + 62, "approval-role");
    svg += text(safeName, x + 16, top + 86, "approval-name");
    svg += text(nip ? `NIP. ${nip}` : "Persetujuan tercatat di sistem", x + 16, top + 108, "approval-meta");
  });

  const rows = Math.ceil(approvals.length / columns);
  return svg + `<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_WIDTH}" height="${Math.max(1, rows) * (cardHeight + 12) - 12}" rx="15" fill="none" stroke="transparent"/>`;
}

function createSvg(request: PermissionRequestDetail): string {
  const kind = getFormKind(request.type.name);
  const title = getTitle(request.type.name, kind);
  const students = formStudents(request, kind);
  const listStudents = kind === "visit" || kind === "home" ? [] : students;
  const approvals = [...request.approvals].sort((a, b) => a.step - b.step);
  const sections: string[] = [];
  let y = 256;

  sections.push(makeHeader(title, request));
  const introLines = wrapText(getIntro(kind), 135);
  sections.push(multilineText(introLines, CONTENT_X, y, "intro", 23));
  y += introLines.length * 23 + 40;

  if (listStudents.length > 0) {
    sections.push(sectionHeader("DAFTAR SISWA", y));
    y += 40;
    for (let offset = 0; offset < listStudents.length; offset += STUDENTS_PER_SECTION) {
      const group = listStudents.slice(offset, offset + STUDENTS_PER_SECTION);
      sections.push(makeStudentTable(group, kind, y, offset));
      y += 42 + group.length * 38 + 22;
    }
  }

  if (kind === "deposit") {
    sections.push(sectionHeader("IDENTITAS PENGAJU", y));
    y += 36;
    const details = makeDetailCards(detailRows(request, kind), y);
    sections.push(details.svg);
    y += details.height + 24;
    sections.push(sectionHeader("DAFTAR BARANG TITIPAN", y));
    y += 36;
    const table = makeDepositTable(request, y);
    sections.push(table.svg);
    y += table.height + 24;
  } else {
    const rows = detailRows(request, kind);
    if (rows.some((row) => row.value?.trim())) {
      sections.push(sectionHeader(
        kind === "visit" || kind === "home" ? "IDENTITAS & RINCIAN IZIN" : "RINCIAN IZIN",
        y,
      ));
      y += 36;
      const details = makeDetailCards(rows, y);
      sections.push(details.svg);
      y += details.height + 24;
    }
  }

  sections.push(sectionHeader("LEMBAR PERSETUJUAN", y));
  y += 38;
  if (approvals.length > 0) {
    sections.push(makeApprovals(request, y));
    y += Math.ceil(approvals.length / (approvals.length > 2 ? 3 : 2)) * 140 + 20;
  } else {
    sections.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_WIDTH}" height="54" rx="12" fill="#f0fdf4" stroke="#bbf7d0"/>`);
    sections.push(text("✓", CONTENT_X + 20, y + 34, "approval-check"));
    sections.push(text("Disetujui melalui sistem", CONTENT_X + 56, y + 33, "approval-name"));
    y += 78;
  }

  const height = y + 104;
  sections.push(`<line x1="${CONTENT_X}" y1="${height - 62}" x2="${CONTENT_X + CONTENT_WIDTH}" y2="${height - 62}" stroke="#e2e8f0"/>`);
  sections.push(text("SMK NEGERI BALI MANDARA  ·  ADMINISTRASI KEASRAMAAN", CONTENT_X, height - 34, "footer"));
  sections.push(text(`Dokumen digital  ·  ${request.id}`, CONTENT_X + CONTENT_WIDTH, height - 34, "footer-right"));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">
    <defs>
      <linearGradient id="background" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#eaf2ff"/><stop offset="1" stop-color="#f8fafc"/>
      </linearGradient>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0f2f6d" flood-opacity=".12"/>
      </filter>
      <style>
        text{font-family:Arial,"Noto Sans",sans-serif;dominant-baseline:alphabetic}
        .logo{fill:#fff;font-size:8px;font-weight:700;letter-spacing:.5px}
        .eyebrow{fill:#bfdbfe;font-size:13px;font-weight:700;letter-spacing:2px}
        .school{fill:#fff;font-size:26px;font-weight:700;letter-spacing:.4px}
        .form-title{fill:#fff;font-size:17px;font-weight:700;letter-spacing:.3px}
        .header-meta{fill:#dbeafe;font-size:11px}
        .status{fill:#166534;font-size:11px;font-weight:700;letter-spacing:1px}
        .intro{fill:#475569;font-size:14px}
        .section-title{fill:#102c68;font-size:15px;font-weight:700;letter-spacing:.7px}
        .table-heading{fill:#315181;font-size:10px;font-weight:700;letter-spacing:.5px}
        .table-cell{fill:#334155;font-size:12px}
        .table-name{fill:#0f172a;font-size:12px;font-weight:700}
        .detail-label{fill:#64748b;font-size:9px;font-weight:700;letter-spacing:.7px}
        .detail-value{fill:#0f172a;font-size:14px;font-weight:600}
        .approval-state{fill:#15803d;font-size:9px;font-weight:700;letter-spacing:.7px}
        .approval-role{fill:#334155;font-size:10px;font-weight:700;letter-spacing:.4px}
        .approval-name{fill:#0f172a;font-size:14px;font-weight:700}
        .approval-meta{fill:#64748b;font-size:10px}
        .approval-check{fill:#15803d;font-size:24px;font-weight:700}
        .footer{fill:#64748b;font-size:9px;font-weight:700;letter-spacing:.5px}
        .footer-right{fill:#64748b;font-size:9px;text-anchor:end}
      </style>
    </defs>
    <rect width="100%" height="100%" fill="url(#background)"/>
    <rect x="${PAPER_X}" y="24" width="${PAPER_WIDTH}" height="${height - 48}" rx="28" fill="#fff" filter="url(#shadow)"/>
    ${sections.join("\n")}
  </svg>`;
}

export async function createPermissionFormPng(
  request: PermissionRequestDetail,
): Promise<Buffer> {
  const svg = createSvg(request);
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
