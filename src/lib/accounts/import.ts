import "server-only";

import ExcelJS from "exceljs";

import type { ImportIssue } from "@/lib/accounts/form-state";
import { STAFF_ROLE_OPTIONS, type StaffRole } from "@/lib/auth/roles";
import {
  importStaffRowSchema,
  importStudentRowSchema,
} from "@/lib/validations/account";

export const IMPORT_MAX_ROWS = 200;

export const STUDENT_IMPORT_HEADERS = [
  "Nama Lengkap",
  "NIS",
  "Grha",
  "Kelas",
] as const;

const HEADER_LABELS: Record<string, string> = {
  fullName: "Nama Lengkap",
  nis: "NIS",
  grha: "Grha",
  kelas: "Kelas",
};

export class StudentImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StudentImportError";
  }
}

export type ParsedStudentRow = {
  rowNumber: number;
  fullName: string;
  nis: string;
  grha: string;
  kelas: string;
};

export type StudentImportParseResult = {
  rows: ParsedStudentRow[];
  errors: ImportIssue[];
  totalRows: number;
};

export const REQUIRED_STAFF_IMPORT_HEADERS = [
  "Nama Lengkap",
  "Jenis Akun",
] as const;

export const STAFF_IMPORT_HEADERS = [
  ...REQUIRED_STAFF_IMPORT_HEADERS,
  "NIP",
] as const;

const STAFF_HEADER_LABELS: Record<string, string> = {
  fullName: "Nama Lengkap",
  role: "Jenis Akun",
  nip: "NIP",
};

export class StaffImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StaffImportError";
  }
}

export type ParsedStaffRow = {
  rowNumber: number;
  fullName: string;
  role: StaffRole;
  nip: string;
};

export type StaffImportParseResult = {
  rows: ParsedStaffRow[];
  errors: ImportIssue[];
  totalRows: number;
};

function getCellText(cell: ExcelJS.Cell): string {
  const value = cell.value;

  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object") {
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }

    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText
        .map((part) => part.text)
        .join("")
        .trim();
    }

    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
  }

  return String(cell.text ?? value).trim();
}

function findSheet(
  workbook: ExcelJS.Workbook,
  preferredName: string,
): ExcelJS.Worksheet | undefined {
  return workbook.getWorksheet(preferredName) ?? workbook.worksheets[0];
}

export async function parseStudentImportWorkbook(
  buffer: ArrayBuffer,
): Promise<StudentImportParseResult> {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new StudentImportError(
      "Berkas tidak dapat dibaca. Pastikan berkas berformat Excel (.xlsx) yang valid.",
    );
  }

  const sheet = findSheet(workbook, "Akun Siswa");

  if (!sheet) {
    throw new StudentImportError("Berkas Excel tidak memiliki lembar kerja.");
  }

  const headerRow = sheet.getRow(1);
  const headerIndex = new Map<string, number>();

  for (let column = 1; column <= headerRow.cellCount; column += 1) {
    const name = getCellText(headerRow.getCell(column)).toLowerCase();

    if (name) {
      headerIndex.set(name, column);
    }
  }

  if (!headerIndex.has("grha")) {
    throw new StudentImportError(
      "Kolom \"Grha\" wajib ada pada baris pertama. Impor tidak dapat diselesaikan tanpa kolom tersebut.",
    );
  }

  const missingHeaders = STUDENT_IMPORT_HEADERS.filter(
    (header) => !headerIndex.has(header.toLowerCase()),
  );

  if (missingHeaders.length > 0) {
    throw new StudentImportError(
      `Kolom berikut tidak ditemukan pada baris pertama: ${missingHeaders.join(", ")}. Gunakan template resmi aplikasi.`,
    );
  }

  const getColumn = (header: (typeof STUDENT_IMPORT_HEADERS)[number]) =>
    headerIndex.get(header.toLowerCase()) ?? 0;

  const rows: ParsedStudentRow[] = [];
  const errors: ImportIssue[] = [];
  const seenNis = new Map<string, number>();
  let totalRows = 0;

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const raw = {
      fullName: getCellText(row.getCell(getColumn("Nama Lengkap"))),
      nis: getCellText(row.getCell(getColumn("NIS"))),
      grha: getCellText(row.getCell(getColumn("Grha"))),
      kelas: getCellText(row.getCell(getColumn("Kelas"))),
    };

    if (Object.values(raw).every((value) => value.length === 0)) {
      continue;
    }

    totalRows += 1;

    if (totalRows > IMPORT_MAX_ROWS) {
      throw new StudentImportError(
        `Berkas berisi lebih dari ${IMPORT_MAX_ROWS} baris data. Pecah impor menjadi beberapa berkas.`,
      );
    }

    const parsed = importStudentRowSchema.safeParse(raw);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const messages = Object.entries(fieldErrors).flatMap(
        ([field, fieldMessages]) =>
          (fieldMessages ?? []).map(
            (message) => `${HEADER_LABELS[field] ?? field}: ${message}`,
          ),
      );

      errors.push({
        row: rowNumber,
        message: messages.join(" ") || "Data baris tidak valid.",
      });
      continue;
    }

    const data = parsed.data;
    const existingNisRow = seenNis.get(data.nis.toLowerCase());

    if (existingNisRow) {
      errors.push({
        row: rowNumber,
        message: `NIS "${data.nis}" duplikat dengan baris ${existingNisRow}.`,
      });
      continue;
    }

    seenNis.set(data.nis.toLowerCase(), rowNumber);
    rows.push({ rowNumber, ...data });
  }

  return { rows, errors, totalRows };
}

export async function parseStaffImportWorkbook(
  buffer: ArrayBuffer,
): Promise<StaffImportParseResult> {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new StaffImportError(
      "Berkas tidak dapat dibaca. Pastikan berkas berformat Excel (.xlsx) yang valid.",
    );
  }

  const sheet = findSheet(workbook, "Akun Pendidik");

  if (!sheet) {
    throw new StaffImportError("Berkas Excel tidak memiliki lembar kerja.");
  }

  const headerRow = sheet.getRow(1);
  const headerIndex = new Map<string, number>();

  for (let column = 1; column <= headerRow.cellCount; column += 1) {
    const name = getCellText(headerRow.getCell(column)).toLowerCase();

    if (name) {
      headerIndex.set(name, column);
    }
  }

  if (
    !headerIndex.has("jenis akun") &&
    headerIndex.has("nama peran")
  ) {
    headerIndex.set("jenis akun", headerIndex.get("nama peran") ?? 0);
  }

  const missingHeaders = REQUIRED_STAFF_IMPORT_HEADERS.filter(
    (header) => !headerIndex.has(header.toLowerCase()),
  );

  if (missingHeaders.length > 0) {
    throw new StaffImportError(
      `Kolom berikut tidak ditemukan pada baris pertama: ${missingHeaders.join(", ")}. Gunakan template resmi aplikasi.`,
    );
  }

  const getColumn = (header: (typeof REQUIRED_STAFF_IMPORT_HEADERS)[number]) =>
  headerIndex.get(header.toLowerCase()) ?? 0;

  const nipColumn = headerIndex.get("nip") ?? 0;

  const rows: ParsedStaffRow[] = [];
  const errors: ImportIssue[] = [];
  const seenNip = new Map<string, number>();
  let totalRows = 0;

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const raw = {
      fullName: getCellText(row.getCell(getColumn("Nama Lengkap"))),
      role: getCellText(row.getCell(getColumn("Jenis Akun"))),
      nip: nipColumn ? getCellText(row.getCell(nipColumn)) : "",
    };

    if (Object.values(raw).every((value) => value.length === 0)) {
      continue;
    }

    totalRows += 1;

    if (totalRows > IMPORT_MAX_ROWS) {
      throw new StaffImportError(
        `Berkas berisi lebih dari ${IMPORT_MAX_ROWS} baris data. Pecah impor menjadi beberapa berkas.`,
      );
    }

    const parsed = importStaffRowSchema.safeParse(raw);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const messages = Object.entries(fieldErrors).flatMap(
        ([field, fieldMessages]) =>
          (fieldMessages ?? []).map(
            (message) => `${STAFF_HEADER_LABELS[field] ?? field}: ${message}`,
          ),
      );

      errors.push({
        row: rowNumber,
        message: messages.join(" ") || "Data baris tidak valid.",
      });
      continue;
    }

    const data = parsed.data;

    if (data.nip) {
      const existingNipRow = seenNip.get(data.nip.toLowerCase());

      if (existingNipRow) {
        errors.push({
          row: rowNumber,
          message: `NIP "${data.nip}" duplikat dengan baris ${existingNipRow}.`,
        });
        continue;
      }

      seenNip.set(data.nip.toLowerCase(), rowNumber);
    }

    rows.push({ rowNumber, ...data });
  }

  return { rows, errors, totalRows };
}

function styleTemplateHeader(sheet: ExcelJS.Worksheet): void {
  const headerRow = sheet.getRow(1);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FF1D4ED8" } },
    };
  });
}

function addStudentImportSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet("Akun Siswa", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Nama Lengkap", key: "fullName", width: 30 },
    { header: "NIS", key: "nis", width: 16 },
    { header: "Grha", key: "grha", width: 18 },
    { header: "Kelas", key: "kelas", width: 18 },
  ];
  styleTemplateHeader(sheet);
  sheet.getColumn("nis").numFmt = "@";

  for (let rowNumber = 2; rowNumber <= IMPORT_MAX_ROWS + 1; rowNumber += 1) {
    sheet.getCell(`A${rowNumber}`).dataValidation = {
      type: "textLength",
      operator: "between",
      formulae: [3, 100],
      allowBlank: true,
      showErrorMessage: true,
      errorTitle: "Nama lengkap tidak valid",
      error: "Nama lengkap harus 3-100 karakter.",
    };
  }
}

function addStaffImportSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet("Akun Pendidik", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Nama Lengkap", key: "fullName", width: 30 },
    { header: "Jenis Akun", key: "role", width: 24 },
    { header: "NIP", key: "nip", width: 18 },
  ];
  styleTemplateHeader(sheet);
  sheet.getColumn("nip").numFmt = "@";

  const roleOptions = STAFF_ROLE_OPTIONS.map((option) => option.label).join(",");

  for (let rowNumber = 2; rowNumber <= IMPORT_MAX_ROWS + 1; rowNumber += 1) {
    sheet.getCell(`A${rowNumber}`).dataValidation = {
      type: "textLength",
      operator: "between",
      formulae: [3, 100],
      allowBlank: true,
      showErrorMessage: true,
      errorTitle: "Nama lengkap tidak valid",
      error: "Nama lengkap harus 3-100 karakter.",
    };
    sheet.getCell(`B${rowNumber}`).dataValidation = {
      type: "list",
      formulae: [`"${roleOptions}"`],
      allowBlank: true,
      showErrorMessage: true,
      errorTitle: "Jenis akun tidak valid",
      error: `Pilih salah satu: ${STAFF_ROLE_OPTIONS.map(
        (option) => option.label,
      ).join(", ")}.`,
    };
  }
}

function addImportGuideSheet(workbook: ExcelJS.Workbook): void {
  const guide = workbook.addWorksheet("Petunjuk");
  guide.columns = [{ width: 20 }, { width: 22 }, { width: 76 }];
  guide.addRow(["Sheet", "Kolom", "Keterangan"]);
  styleTemplateHeader(guide);

  const guideRows: Array<[string, string, string]> = [
    ["Akun Siswa", "Nama Lengkap", "Wajib. Nama lengkap siswa, 3-100 karakter."],
    ["Akun Siswa", "NIS", "Wajib. Nomor Induk Siswa, harus unik. Gunakan format teks agar angka nol di depan tidak hilang."],
    ["Akun Siswa", "Grha", "Wajib. Nama grha/asrama, 2-50 karakter."],
    ["Akun Siswa", "Kelas", "Wajib. Kelas siswa, maksimal 50 karakter."],
    ["Akun Siswa", "Contoh baris", "Ahmad Fauzi | 24001 | Grha A | X IPA 1"],
    ["Akun Pendidik", "Nama Lengkap", "Wajib. Nama lengkap tenaga pendidik, 3-100 karakter."],
    [
      "Akun Pendidik",
      "Jenis Akun",
      `Wajib. Pilih salah satu: ${STAFF_ROLE_OPTIONS.map(
        (option) => option.label,
      ).join(", ")} (${STAFF_ROLE_OPTIONS.map(
        (option) => option.value,
      ).join(", ")}). Jabatan tambahan diatur admin setelah akun dibuat.`,
    ],
    ["Akun Pendidik", "NIP", "Opsional. Nomor Induk Pegawai, harus unik jika diisi. Kolom NIP boleh dikosongkan atau tidak disertakan; baris tanpa NIP tetap dibuat sebagai akun tanpa NIP. Gunakan format teks agar angka nol di depan tidak hilang."],
    ["Akun Pendidik", "Contoh baris", "Siti Rahmawati | Guru | 19870101 (NIP boleh dikosongkan)"],
    ["Umum", "Username", "Dibuat otomatis dari nama lengkap. Akun siswa: kata terakhir, maksimal 6 karakter. Akun pendidik: dua kata pertama tanpa awalan 'I'/'Ni', maksimal 9 karakter (mis. Gede Sucipta, S.Pd menjadi gedesucip). Tidak perlu diisi."],
    ["Umum", "Password", "Password awal otomatis 123456. Pengguna wajib membuat username dan password pribadi saat login pertama."],
    ["Umum", "Cara pakai", "Isi sheet Akun Siswa atau Akun Pendidik sesuai kebutuhan, lalu unggah melalui menu impor yang bersangkutan. Sheet yang tidak dipakai boleh dikosongkan."],
  ];

  for (const [sheet, column, description] of guideRows) {
    guide.addRow([sheet, column, description]);
  }

  guide.eachRow((row, rowNumber) => {
    row.alignment = { vertical: "top", wrapText: true };
    if (rowNumber === 1) {
      return;
    }

    row.getCell(1).font = { bold: true };
  });
}

/** Satu template untuk siswa dan tenaga pendidik, masing-masing pada sheet tersendiri. */
export async function buildAccountImportTemplate(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "E-Dispen";
  workbook.created = new Date();

  addStudentImportSheet(workbook);
  addStaffImportSheet(workbook);
  addImportGuideSheet(workbook);

  return Buffer.from(await workbook.xlsx.writeBuffer());
}


